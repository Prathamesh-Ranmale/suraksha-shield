const {
  User,
  Policy,
  Recommendation,
  SavedPolicy,
  Provider,
  Enquiry,
} = require('../models');
const { toCsv } = require('../utils/csvExport');
const { generateCatalogPdf } = require('../utils/pdfGenerator');

async function getAdminAnalytics() {
  const [
    searchesByCategory,
    premiumDistribution,
    coveragePreferences,
    monthlyUsers,
    popularSaved,
    rejectionReasons,
    recommendationTrends,
  ] = await Promise.all([
    Recommendation.aggregate([
      { $group: { _id: '$category', searches: { $sum: 1 } } },
      { $sort: { searches: -1 } },
    ]),
    Policy.aggregate([
      { $match: { status: 'active' } },
      {
        $bucket: {
          groupBy: '$premium',
          boundaries: [0, 4000, 7000, 10000, 15000, 1000000],
          default: '15000+',
          output: { count: { $sum: 1 } },
        },
      },
    ]),
    Recommendation.aggregate([
      {
        $group: {
          _id: '$category',
          avgRequiredCoverage: { $avg: '$requirementsSnapshot.requiredCoverage' },
          avgBudget: { $avg: '$requirementsSnapshot.budget' },
        },
      },
    ]),
    User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          users: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    SavedPolicy.aggregate([
      { $group: { _id: '$policyId', saves: { $sum: 1 } } },
      { $sort: { saves: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: 'policies',
          localField: '_id',
          foreignField: '_id',
          as: 'policy',
        },
      },
      { $unwind: { path: '$policy', preserveNullAndEmptyArrays: false } },
      { $project: { name: '$policy.name', provider: '$policy.provider', saves: 1 } },
    ]),
    Recommendation.aggregate([
      { $unwind: '$rejectedPolicies' },
      { $unwind: '$rejectedPolicies.reasons' },
      { $group: { _id: '$rejectedPolicies.reasons', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    Recommendation.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          recommendations: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  const bucketLabels = {
    0: '₹0–4k',
    4000: '₹4k–7k',
    7000: '₹7k–10k',
    10000: '₹10k–15k',
    15000: '₹15k+',
  };

  return {
    searchesByCategory: searchesByCategory.map((s) => ({ category: s._id, searches: s.searches })),
    premiumDistribution: premiumDistribution.map((b) => ({
      range: bucketLabels[b._id] || String(b._id),
      count: b.count,
    })),
    coveragePreferences: coveragePreferences.map((c) => ({
      category: c._id,
      avgRequiredCoverage: Math.round(c.avgRequiredCoverage || 0),
      avgBudget: Math.round(c.avgBudget || 0),
    })),
    monthlyUserActivity: monthlyUsers.map((m) => ({ month: m._id, users: m.users })),
    popularPolicies: popularSaved,
    commonRejectionReasons: rejectionReasons.map((r) => ({ reason: r._id, count: r.count })),
    recommendationTrends: recommendationTrends.map((t) => ({
      month: t._id,
      recommendations: t.recommendations,
    })),
    disclaimer:
      'Analytics reflect recommendation searches and saved policies — not actual policy purchases or revenue.',
  };
}

async function exportAdminReport(reportType = 'catalogue', format = 'csv') {
  if (reportType === 'providers') {
    const providers = await Provider.find({}).sort({ name: 1 }).lean();
    const csv = toCsv(
      [
        { label: 'Name', key: 'name' },
        { label: 'Slug', key: 'slug' },
        { label: 'Verified', key: 'isVerified' },
        { label: 'Active', key: 'isActive' },
        { label: 'Website', key: 'website' },
      ],
      providers
    );
    return { contentType: 'text/csv', fileName: 'providers-report.csv', body: csv };
  }

  if (reportType === 'enquiries') {
    const enquiries = await Enquiry.find({})
      .populate('policyId', 'name provider')
      .sort({ createdAt: -1 })
      .lean();
    const csv = toCsv(
      [
        { label: 'Date', getter: (e) => new Date(e.createdAt).toISOString() },
        { label: 'Policy', getter: (e) => e.policyId?.name || '' },
        { label: 'Contact Email', key: 'contactEmail' },
        { label: 'Status', key: 'status' },
        { label: 'Consent', key: 'followUpConsent' },
      ],
      enquiries
    );
    return { contentType: 'text/csv', fileName: 'enquiries-report.csv', body: csv };
  }

  if (reportType === 'customers') {
    const users = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();
    const csv = toCsv(
      [
        { label: 'First Name', key: 'firstName' },
        { label: 'Last Name', key: 'lastName' },
        { label: 'Email', key: 'email' },
        { label: 'Active', key: 'isActive' },
        { label: 'Joined', getter: (u) => new Date(u.createdAt).toISOString() },
      ],
      users
    );
    return { contentType: 'text/csv', fileName: 'customers-report.csv', body: csv };
  }

  // Default: policy catalogue report (CSV or PDF)
  const policies = await Policy.find({}).sort({ type: 1, premium: 1 }).lean();
  if (format === 'pdf') {
    const pdfBuffer = await generateCatalogPdf(policies);
    return { contentType: 'application/pdf', fileName: 'policy-catalogue-report.pdf', body: pdfBuffer };
  }

  const csv = toCsv(
    [
      { label: 'Name', key: 'name' },
      { label: 'Provider', key: 'provider' },
      { label: 'Category', key: 'type' },
      { label: 'Status', key: 'status' },
      { label: 'Annual Premium (INR)', key: 'premium' },
      { label: 'Coverage (INR)', key: 'coverage' },
      { label: 'Risk Level', key: 'riskLevel' },
      { label: 'Pricing Basis', key: 'pricingBasis' },
      { label: 'Min Age', key: 'minAge' },
      { label: 'Max Age', key: 'maxAge' },
      { label: 'Version', key: 'version' },
    ],
    policies
  );
  return { contentType: 'text/csv', fileName: 'policy-catalogue-report.csv', body: csv };
}

module.exports = { getAdminAnalytics, exportAdminReport };
