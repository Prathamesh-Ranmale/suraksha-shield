/**
 * Non-destructive, idempotent migration script for existing policiesDB records.
 *
 * SAFETY GUARANTEES:
 * - Never calls deleteMany(), deleteOne(), drop(), or dropIndexes().
 * - Defaults to --dry-run (reads only, writes nothing). Pass --apply to write.
 * - Preserves all existing _id values, password hashes, and legacy collections.
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const {
  User,
  Provider,
  Policy,
  SavedPolicy,
  PolicyBenefit,
  PolicyExclusion,
  EligibilityRule,
  UserRequirement,
  Recommendation,
  Comparison,
  Notification,
  AuditLog,
  Enquiry,
} = require('../src/models');
const logger = require('../src/utils/logger');

const APPLY = process.argv.includes('--apply');
const MODE = APPLY ? 'APPLY' : 'DRY-RUN';

function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getCategoryDefaults(type) {
  switch (type) {
    case 'health':
      return { minAge: 18, maxAge: 65, durationYears: 1, waitingPeriodDays: 30, deductible: 0 };
    case 'life':
      return { minAge: 18, maxAge: 60, durationYears: 20, waitingPeriodDays: 0, deductible: 0 };
    case 'car':
      return { minAge: 18, maxAge: 75, durationYears: 1, waitingPeriodDays: 0, deductible: 1000 };
    default:
      return { minAge: 18, maxAge: 65, durationYears: 1, waitingPeriodDays: 30, deductible: 0 };
  }
}

async function runMigration() {
  logger.info(`Starting legacy data migration [${MODE}]`);
  await connectDB(env.mongoUri);

  const db = mongoose.connection.db;
  const summary = {
    mode: MODE,
    providersCreated: 0,
    providersExisting: 0,
    policiesUpdated: 0,
    usersUpdated: 0,
    savedPoliciesCreated: 0,
    adminsMigrated: 0,
    indexesEnsured: false,
  };

  // 1. Upsert Provider records from distinct policies.provider strings
  const policiesRaw = await db.collection('policies').find({}).toArray();
  const providerNames = [...new Set(policiesRaw.map((p) => (p.provider || '').trim()).filter(Boolean))];
  const providerMap = new Map();

  for (const name of providerNames) {
    const slug = slugify(name);
    const existing = await Provider.findOne({ slug }).lean();
    if (existing) {
      providerMap.set(name, existing._id);
      summary.providersExisting += 1;
    } else if (APPLY) {
      const created = await Provider.create({
        name,
        slug,
        description: `Imported demonstration provider profile for ${name}.`,
        isVerified: false,
        isActive: true,
      });
      providerMap.set(name, created._id);
      summary.providersCreated += 1;
    } else {
      summary.providersCreated += 1;
    }
  }

  // 2. Backfill missing fields on policies in-place ($set only)
  for (const doc of policiesRaw) {
    const updates = {};
    const normalizedType = doc.type === 'vehicle' ? 'car' : String(doc.type || '').toLowerCase();
    const defaults = getCategoryDefaults(normalizedType);

    if (doc.type !== normalizedType && normalizedType) updates.type = normalizedType;
    if (!doc.providerId && providerMap.has((doc.provider || '').trim())) {
      updates.providerId = providerMap.get(doc.provider.trim());
    }
    if (!doc.status) updates.status = 'active';
    if (!doc.pricingBasis) updates.pricingBasis = 'indicative_sample';
    if (!doc.quoteSource) {
      updates.quoteSource = 'Demonstration sample pricing — not a guaranteed customer quotation';
    }
    if (!doc.lastVerifiedDate) updates.lastVerifiedDate = new Date();
    if (doc.minAge == null) updates.minAge = defaults.minAge;
    if (doc.maxAge == null) updates.maxAge = defaults.maxAge;
    if (doc.durationYears == null) updates.durationYears = defaults.durationYears;
    if (doc.waitingPeriodDays == null) updates.waitingPeriodDays = defaults.waitingPeriodDays;
    if (doc.deductible == null) updates.deductible = defaults.deductible;
    if (!doc.paymentFrequency) updates.paymentFrequency = 'annual';
    if (!doc.validityStart) updates.validityStart = new Date('2025-01-01T00:00:00.000Z');
    if (!doc.validityEnd) updates.validityEnd = new Date('2030-12-31T23:59:59.999Z');
    if (doc.version == null) updates.version = 1;
    if (!doc.createdAt) updates.createdAt = new Date();
    if (!doc.updatedAt) updates.updatedAt = new Date();

    if (Object.keys(updates).length > 0) {
      summary.policiesUpdated += 1;
      if (APPLY) {
        await db.collection('policies').updateOne({ _id: doc._id }, { $set: updates });
      }
    }
  }

  // 3. Backfill users + copy allocatedPolicies non-destructively into savedPolicies
  const usersRaw = await db.collection('users').find({}).toArray();
  const existingPolicyIds = new Set(policiesRaw.map((p) => String(p._id)));

  for (const userDoc of usersRaw) {
    const updates = {};
    if (!userDoc.role) updates.role = 'customer';
    if (userDoc.isActive == null) updates.isActive = true;
    if (!userDoc.notificationPreferences) {
      updates.notificationPreferences = {
        inApp: true,
        email: true,
        sms: false,
        policyUpdates: true,
        premiumChanges: true,
        newPolicies: false,
      };
    }
    if (!userDoc.consent) {
      updates.consent = {
        privacyAccepted: false,
        privacyAcceptedAt: null,
        sensitiveDataConsent: false,
        sensitiveDataConsentAt: null,
        marketingConsent: false,
      };
    }
    if (!userDoc.createdAt) updates.createdAt = new Date();
    if (!userDoc.updatedAt) updates.updatedAt = new Date();

    if (Object.keys(updates).length > 0) {
      summary.usersUpdated += 1;
      if (APPLY) {
        await db.collection('users').updateOne({ _id: userDoc._id }, { $set: updates });
      }
    }

    if (Array.isArray(userDoc.allocatedPolicies)) {
      for (const polId of userDoc.allocatedPolicies) {
        if (!existingPolicyIds.has(String(polId))) continue;
        const alreadySaved = await SavedPolicy.findOne({
          userId: userDoc._id,
          policyId: polId,
        }).lean();
        if (!alreadySaved) {
          summary.savedPoliciesCreated += 1;
          if (APPLY) {
            const polDoc = policiesRaw.find((p) => String(p._id) === String(polId));
            await SavedPolicy.updateOne(
              { userId: userDoc._id, policyId: polId },
              {
                $setOnInsert: {
                  userId: userDoc._id,
                  policyId: polId,
                  notes: 'Migrated from legacy saved/allocated list',
                  savedPriceSnapshot: {
                    premium: polDoc ? polDoc.premium : null,
                    coverage: polDoc ? polDoc.coverage : null,
                    policyVersion: polDoc && polDoc.version ? polDoc.version : 1,
                  },
                },
              },
              { upsert: true }
            );
          }
        }
      }
    }
  }

  // 4. Copy legacy admins into users collection with role='admin' (admins collection untouched)
  const collections = await db.listCollections({ name: 'admins' }).toArray();
  if (collections.length > 0) {
    const legacyAdmins = await db.collection('admins').find({}).toArray();
    for (const adminDoc of legacyAdmins) {
      const email = String(adminDoc.email || '').toLowerCase().trim();
      if (!email) continue;
      const existingUser = await db.collection('users').findOne({ email });
      if (!existingUser) {
        summary.adminsMigrated += 1;
        if (APPLY) {
          await db.collection('users').insertOne({
            firstName: 'Platform',
            lastName: 'Admin',
            email,
            password: adminDoc.password, // preserve existing bcrypt hash
            role: 'admin',
            isActive: true,
            allocatedPolicies: [],
            refreshTokens: [],
            notificationPreferences: {
              inApp: true,
              email: true,
              sms: false,
              policyUpdates: true,
              premiumChanges: true,
              newPolicies: false,
            },
            consent: {
              privacyAccepted: true,
              privacyAcceptedAt: new Date(),
              sensitiveDataConsent: false,
              sensitiveDataConsentAt: null,
              marketingConsent: false,
            },
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      }
    }
  }

  // 5. Ensure indexes without dropping existing ones
  if (APPLY) {
    const models = [
      User,
      Provider,
      Policy,
      PolicyBenefit,
      PolicyExclusion,
      EligibilityRule,
      UserRequirement,
      Recommendation,
      SavedPolicy,
      Comparison,
      Notification,
      AuditLog,
      Enquiry,
    ];
    for (const model of models) {
      await model.createIndexes();
    }
    summary.indexesEnsured = true;
  }

  logger.info(`Legacy data migration finished [${MODE}]`, summary);
  return summary;
}

if (require.main === module) {
  runMigration()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch(async (err) => {
      logger.error('Migration failed', { message: err.message });
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = { runMigration, slugify, getCategoryDefaults };
