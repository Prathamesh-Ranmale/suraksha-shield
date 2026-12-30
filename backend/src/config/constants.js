const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  ADMIN: 'admin',
});

const INSURANCE_CATEGORIES = Object.freeze(['health', 'life', 'car']);

const RISK_LEVELS = Object.freeze(['low', 'medium', 'high']);

const POLICY_STATUSES = Object.freeze(['active', 'inactive', 'archived', 'draft']);

const PAYMENT_FREQUENCIES = Object.freeze(['monthly', 'quarterly', 'semi_annual', 'annual']);

const PRICING_BASES = Object.freeze([
  'indicative_sample',
  'provider_published_rate',
  'manual_admin_entry',
  'verified_api_quote',
]);

const DOCUMENT_TYPES = Object.freeze([
  'brochure',
  'terms_and_conditions',
  'product_info',
  'benefit_illustration',
  'policy_wording',
  'customer_upload',
]);

const NOTIFICATION_TYPES = Object.freeze([
  'policy_update',
  'premium_change',
  'new_relevant_policy',
  'saved_policy_change',
  'announcement',
  'enquiry_status_change',
]);

const ENQUIRY_STATUSES = Object.freeze([
  'submitted',
  'under_review',
  'contacted',
  'documents_requested',
  'redirected_to_insurer',
  'closed',
]);

const DEFAULT_SCORING_WEIGHTS = Object.freeze({
  coverageSuitability: 0.35,
  premiumAffordability: 0.30,
  benefitsSuitability: 0.20,
  customerPreferences: 0.15,
});

module.exports = {
  ROLES,
  INSURANCE_CATEGORIES,
  RISK_LEVELS,
  POLICY_STATUSES,
  PAYMENT_FREQUENCIES,
  PRICING_BASES,
  DOCUMENT_TYPES,
  NOTIFICATION_TYPES,
  ENQUIRY_STATUSES,
  DEFAULT_SCORING_WEIGHTS,
};
