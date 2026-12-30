import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert, formatINR } from '../../components/common/UiFeedback';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.dashboard();
      setData(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  const m = data.metrics;
  const statCards = [
    { label: 'Total Customers', value: m.totalCustomers },
    { label: 'Active Policies', value: m.activePolicies },
    { label: 'Inactive / Archived', value: `${m.inactivePolicies} / ${m.archivedPolicies}` },
    { label: 'Active Providers', value: m.totalProviders },
    { label: 'Recommendation Searches', value: m.totalRecommendations },
    { label: 'Saved Policies', value: m.totalSavedPolicies },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Admin Overview</h2>
          <p className="text-secondary mb-0">Catalog governance, users, and operational metrics.</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/policies/new" className="btn btn-ss-primary">
            + Add Policy
          </Link>
          <Link to="/admin/providers" className="btn btn-outline-primary">
            Manage Providers
          </Link>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {statCards.map((card) => (
          <div className="col-sm-6 col-xl-4" key={card.label}>
            <div className="ss-card ss-stat-card p-4">
              <div className="small text-secondary text-uppercase fw-semibold mb-1">{card.label}</div>
              <div className="fs-2 fw-bold text-ss-primary">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="ss-card p-4 mb-3">
        <h5 className="fw-bold mb-3">Active Policy Breakdown by Category</h5>
        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Category</th>
                <th>Active Policies</th>
                <th>Average Indicative Premium</th>
              </tr>
            </thead>
            <tbody>
              {data.categoryBreakdown.map((c) => (
                <tr key={c.category}>
                  <td className="text-capitalize fw-semibold">{c.category} Insurance</td>
                  <td>{c.count}</td>
                  <td>{formatINR(c.avgPremium)} / yr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="ss-disclaimer">{data.note}</div>
    </div>
  );
}
