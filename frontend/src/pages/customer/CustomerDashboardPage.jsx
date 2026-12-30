import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userApi } from '../../services/endpoints';
import { LoadingSpinner, ErrorAlert, formatINR } from '../../components/common/UiFeedback';

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState({ recommendations: [], comparisons: [], savedPolicies: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    userApi
      .getHistory()
      .then((res) => setHistory(res.data.data))
      .catch(() => setError('Could not load dashboard summary.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Welcome, {user?.firstName}</h2>
          <p className="text-secondary mb-0">Manage your requirements, recommendations, saved policies, and enquiries.</p>
        </div>
        <Link to="/optimizer" className="btn btn-ss-primary px-4">
          Run Policy Optimizer
        </Link>
      </div>

      <ErrorAlert message={error} />

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="ss-card ss-stat-card p-4">
            <div className="small text-secondary text-uppercase fw-semibold">Recommendation Runs</div>
            <div className="fs-2 fw-bold text-ss-primary">{history.recommendations.length}</div>
            <Link to="/history" className="small fw-semibold">View history →</Link>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card ss-stat-card p-4">
            <div className="small text-secondary text-uppercase fw-semibold">Saved Policies</div>
            <div className="fs-2 fw-bold text-ss-primary">{history.savedPolicies.length}</div>
            <Link to="/favorites" className="small fw-semibold">Manage favourites →</Link>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card ss-stat-card p-4">
            <div className="small text-secondary text-uppercase fw-semibold">Comparisons Saved</div>
            <div className="fs-2 fw-bold text-ss-primary">{history.comparisons.length}</div>
            <Link to="/compare" className="small fw-semibold">Open comparator →</Link>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Recent Recommendations</h5>
            {history.recommendations.length === 0 ? (
              <p className="text-secondary mb-0">No searches yet. Start the optimizer to get tailored backtracking recommendations.</p>
            ) : (
              <div className="list-group list-group-flush">
                {history.recommendations.slice(0, 5).map((r) => (
                  <Link key={r._id} to={`/recommendations/${r._id}`} className="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-0">
                    <div>
                      <div className="fw-semibold text-capitalize">{r.category} ({r.mode} mode)</div>
                      <div className="small text-secondary">{new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                    <span className="badge bg-primary-subtle text-primary">{r.recommendedResults?.length || 0} matches</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Saved Favourites</h5>
            {history.savedPolicies.length === 0 ? (
              <p className="text-secondary mb-0">No saved policies yet. Browse policies to bookmark favourites.</p>
            ) : (
              <div className="list-group list-group-flush">
                {history.savedPolicies.slice(0, 5).map((s) => (
                  <Link key={s._id} to={`/policies/${s.policyId?._id}`} className="list-group-item list-group-item-action d-flex justify-content-between align-items-center px-0">
                    <div>
                      <div className="fw-semibold">{s.policyId?.name || 'Policy'}</div>
                      <div className="small text-secondary">{s.policyId?.provider}</div>
                    </div>
                    <span className="fw-semibold text-ss-primary">{formatINR(s.policyId?.premium)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
