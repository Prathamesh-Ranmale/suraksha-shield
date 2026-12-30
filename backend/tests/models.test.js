const mongoose = require('mongoose');
const models = require('../src/models');
const { escapeRegex } = require('../src/utils/regexEscape');
const { slugify, getCategoryDefaults } = require('../scripts/migrateLegacyData');

describe('Phase 2 Mongoose Models & Utilities', () => {
  test('exports all 13 required models with exact collection names', () => {
    const expectedCollections = {
      User: 'users',
      Provider: 'providers',
      Policy: 'policies',
      PolicyBenefit: 'policyBenefits',
      PolicyExclusion: 'policyExclusions',
      EligibilityRule: 'eligibilityRules',
      UserRequirement: 'userRequirements',
      Recommendation: 'recommendations',
      SavedPolicy: 'savedPolicies',
      Comparison: 'comparisons',
      Notification: 'notifications',
      AuditLog: 'auditLogs',
      Enquiry: 'enquiries',
    };

    for (const [modelName, collectionName] of Object.entries(expectedCollections)) {
      expect(models[modelName]).toBeDefined();
      expect(models[modelName].collection.collectionName).toBe(collectionName);
    }
  });

  test('User schema strips password, refreshTokens, and reset tokens from JSON', async () => {
    const user = new models.User({
      firstName: 'Aarav',
      lastName: 'Sharma',
      email: 'AARAV@Example.com',
      password: 'hashed_secret_password',
      refreshTokens: [{ tokenHash: 'abc', expiresAt: new Date(Date.now() + 60000) }],
      passwordResetTokenHash: 'reset_hash',
    });

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.email).toBe('aarav@example.com');
    expect(user.role).toBe('customer');
    expect(user.isActive).toBe(true);

    const json = user.toJSON();
    expect(json.password).toBeUndefined();
    expect(json.refreshTokens).toBeUndefined();
    expect(json.passwordResetTokenHash).toBeUndefined();
  });

  test('Policy schema enforces age bounds, validity dates, and positive coverage', async () => {
    const validPolicy = new models.Policy({
      name: 'Health Shield Plus',
      type: 'health',
      provider: 'Star Health',
      premium: 8500,
      coverage: 500000,
      riskLevel: 'low',
      minAge: 18,
      maxAge: 65,
      validityStart: new Date('2025-01-01'),
      validityEnd: new Date('2027-01-01'),
    });
    await expect(validPolicy.validate()).resolves.toBeUndefined();
    expect(validPolicy.pricingBasis).toBe('indicative_sample');
    expect(validPolicy.status).toBe('active');

    const badAge = new models.Policy({
      name: 'Invalid Age Plan',
      type: 'health',
      provider: 'Star Health',
      premium: 5000,
      coverage: 300000,
      riskLevel: 'low',
      minAge: 60,
      maxAge: 30,
    });
    await expect(badAge.validate()).rejects.toThrow(/maxAge/);

    const badDates = new models.Policy({
      name: 'Invalid Dates Plan',
      type: 'life',
      provider: 'LIC',
      premium: 5000,
      coverage: 500000,
      riskLevel: 'medium',
      validityStart: new Date('2028-01-01'),
      validityEnd: new Date('2025-01-01'),
    });
    await expect(badDates.validate()).rejects.toThrow(/validityEnd/);

    const zeroCoverage = new models.Policy({
      name: 'Zero Cover',
      type: 'car',
      provider: 'Acko',
      premium: 2500,
      coverage: 0,
      riskLevel: 'low',
    });
    await expect(zeroCoverage.validate()).rejects.toThrow(/Coverage amount/);
  });

  test('Comparison schema allows 2 to 4 policies only', async () => {
    const id = () => new mongoose.Types.ObjectId();

    const one = new models.Comparison({ userId: id(), policyIds: [id()] });
    await expect(one.validate()).rejects.toThrow(/between 2 and 4/);

    const three = new models.Comparison({ userId: id(), policyIds: [id(), id(), id()] });
    await expect(three.validate()).resolves.toBeUndefined();

    const five = new models.Comparison({ userId: id(), policyIds: [id(), id(), id(), id(), id()] });
    await expect(five.validate()).rejects.toThrow(/between 2 and 4/);
  });

  test('Recommendation schema defaults to backtracking engine with disclaimer', async () => {
    const rec = new models.Recommendation({
      userId: new mongoose.Types.ObjectId(),
      category: 'health',
      requirementsSnapshot: { budget: 10000, requiredCoverage: 500000 },
    });
    await expect(rec.validate()).resolves.toBeUndefined();
    expect(rec.algorithmMeta.engine).toBe('backtracking');
    expect(rec.mode).toBe('single');
    expect(rec.disclaimer).toMatch(/do not guarantee/i);
  });

  test('escapeRegex neutralizes regex metacharacters', () => {
    expect(escapeRegex('Star (Health)+ [2026].*?')).toBe('Star \\(Health\\)\\+ \\[2026\\]\\.\\*\\?');
  });

  test('migration helpers produce consistent slugs and category defaults', () => {
    expect(slugify('Aditya Birla Health')).toBe('aditya-birla-health');
    expect(getCategoryDefaults('car').deductible).toBe(1000);
    expect(getCategoryDefaults('life').durationYears).toBe(20);
    expect(getCategoryDefaults('health').waitingPeriodDays).toBe(30);
  });
});
