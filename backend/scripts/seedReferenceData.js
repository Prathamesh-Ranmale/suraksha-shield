/**
 * Non-destructive, idempotent reference data seeding script.
 *
 * SAFETY GUARANTEES:
 * - Never calls deleteMany() or modifies/removes existing records.
 * - Defaults to --dry-run. Pass --apply to write.
 * - Only adds PolicyBenefit / PolicyExclusion / EligibilityRule documents for
 *   policies that currently have none.
 * - Optional admin bootstrap runs ONLY when BOOTSTRAP_ADMIN_EMAIL and
 *   BOOTSTRAP_ADMIN_PASSWORD are set via environment variables.
 */
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const {
  User,
  Policy,
  PolicyBenefit,
  PolicyExclusion,
  EligibilityRule,
} = require('../src/models');
const logger = require('../src/utils/logger');

const APPLY = process.argv.includes('--apply');
const MODE = APPLY ? 'APPLY' : 'DRY-RUN';

const CATEGORY_TEMPLATES = {
  health: {
    benefits: [
      { title: 'Cashless Hospitalization', description: 'In-patient hospitalization across insurer network hospitals (illustrative).', category: 'hospitalization', isCore: true },
      { title: 'Pre & Post Hospitalization', description: 'Covers eligible medical expenses before admission and after discharge (illustrative).', category: 'medical', isCore: true },
      { title: 'Daycare Procedures', description: 'Select procedures requiring less than 24-hour hospitalization (illustrative).', category: 'medical', isCore: false },
    ],
    exclusions: [
      { title: 'Pre-existing Disease Waiting Period', description: 'Conditions disclosed at entry are subject to waiting period per policy wording.', severity: 'standard' },
      { title: 'Cosmetic & Aesthetic Treatments', description: 'Non-medically necessary cosmetic procedures are excluded.', severity: 'permanent' },
    ],
    rules: [
      { ruleType: 'age', operator: 'between', minValue: 18, maxValue: 65, description: 'Entry age eligibility 18–65 years (demonstration default).', isMandatory: true },
    ],
  },
  life: {
    benefits: [
      { title: 'Death Benefit Cover', description: 'Lump-sum payout to nominee subject to policy terms (illustrative).', category: 'protection', isCore: true },
      { title: 'Tax Benefit Eligibility', description: 'May qualify for prevailing tax deductions per applicable law (verify with advisor).', category: 'tax', isCore: false },
    ],
    exclusions: [
      { title: 'First-Year Suicide Clause', description: 'Standard waiting/exclusion terms apply per policy wording.', severity: 'major' },
      { title: 'Non-Disclosure of Material Facts', description: 'Claims may be declined if material health/lifestyle details are withheld.', severity: 'permanent' },
    ],
    rules: [
      { ruleType: 'age', operator: 'between', minValue: 18, maxValue: 60, description: 'Entry age eligibility 18–60 years (demonstration default).', isMandatory: true },
    ],
  },
  car: {
    benefits: [
      { title: 'Third-Party Liability Cover', description: 'Covers legal liability for third-party bodily injury or property damage (illustrative).', category: 'liability', isCore: true },
      { title: 'Own Damage Protection', description: 'Covers accidental damage, theft, or natural calamities on comprehensive plans (illustrative).', category: 'damage', isCore: true },
    ],
    exclusions: [
      { title: 'Driving Without Valid License', description: 'Losses occurring without a valid driving license are excluded.', severity: 'permanent' },
      { title: 'Drunk Driving / Illegal Use', description: 'Claims arising from driving under the influence or commercial misuse are excluded.', severity: 'permanent' },
    ],
    rules: [
      { ruleType: 'age', operator: 'between', minValue: 18, maxValue: 75, description: 'Registered owner/driver age 18–75 years (demonstration default).', isMandatory: true },
      { ruleType: 'vehicle_age', operator: 'lte', maxValue: 15, description: 'Vehicle age up to 15 years (demonstration default).', isMandatory: false },
    ],
  },
};

async function seedReferenceData() {
  logger.info(`Starting non-destructive reference seeding [${MODE}]`);
  await connectDB(env.mongoUri);

  const summary = {
    mode: MODE,
    benefitsToCreate: 0,
    exclusionsToCreate: 0,
    rulesToCreate: 0,
    adminBootstrapped: false,
  };

  const policies = await Policy.find({}).select('_id type minAge maxAge').lean();

  for (const policy of policies) {
    const template = CATEGORY_TEMPLATES[policy.type];
    if (!template) continue;

    const existingBenefitCount = await PolicyBenefit.countDocuments({ policyId: policy._id });
    if (existingBenefitCount === 0) {
      summary.benefitsToCreate += template.benefits.length;
      if (APPLY) {
        await PolicyBenefit.insertMany(
          template.benefits.map((b) => ({ ...b, policyId: policy._id }))
        );
      }
    }

    const existingExclusionCount = await PolicyExclusion.countDocuments({ policyId: policy._id });
    if (existingExclusionCount === 0) {
      summary.exclusionsToCreate += template.exclusions.length;
      if (APPLY) {
        await PolicyExclusion.insertMany(
          template.exclusions.map((e) => ({ ...e, policyId: policy._id }))
        );
      }
    }

    const existingRuleCount = await EligibilityRule.countDocuments({ policyId: policy._id });
    if (existingRuleCount === 0) {
      summary.rulesToCreate += template.rules.length;
      if (APPLY) {
        await EligibilityRule.insertMany(
          template.rules.map((r) => ({
            ...r,
            minValue: r.ruleType === 'age' ? (policy.minAge ?? r.minValue) : r.minValue,
            maxValue: r.ruleType === 'age' ? (policy.maxAge ?? r.maxValue) : r.maxValue,
            policyId: policy._id,
          }))
        );
      }
    }
  }

  // Optional initial admin bootstrap from env variables (no hardcoded credentials)
  if (env.bootstrapAdminEmail && env.bootstrapAdminPassword) {
    const normalizedEmail = env.bootstrapAdminEmail.toLowerCase().trim();
    const existingAdmin = await User.findOne({ email: normalizedEmail }).lean();
    if (!existingAdmin) {
      summary.adminBootstrapped = true;
      if (APPLY) {
        const hashedPassword = await bcrypt.hash(env.bootstrapAdminPassword, 12);
        await User.create({
          firstName: 'Platform',
          lastName: 'Admin',
          email: normalizedEmail,
          password: hashedPassword,
          role: 'admin',
          isActive: true,
          consent: { privacyAccepted: true, privacyAcceptedAt: new Date() },
        });
      }
    }
  }

  logger.info(`Reference seeding finished [${MODE}]`, summary);
  return summary;
}

if (require.main === module) {
  seedReferenceData()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch(async (err) => {
      logger.error('Reference seeding failed', { message: err.message });
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = { seedReferenceData };
