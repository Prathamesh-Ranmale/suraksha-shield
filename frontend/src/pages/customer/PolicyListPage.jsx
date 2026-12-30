import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { policyApi, savedPolicyApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert, EmptyState, formatINR } from '../../components/common/UiFeedback';

export function PolicyListPage() {
  const { user } = useAuth();
  const { togglePolicy, isSelected } = useCompare();
  const [policies, setPolicies] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', type: 'all', riskLevel: 'all', sortBy: 'premium_asc', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchPolicies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: filters.page, limit: 12, sortBy: filters.sortBy };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.type !== 'all') params.type = filters.type;
      if (filters.riskLevel !== 'all') params.riskLevel = filters.riskLevel;
      const { data } = await policyApi.list(params);
      setPolicies(data.data.policies);
      setMeta(data.meta);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load policies.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Active Insurance Policies</h2>
          <p className="text-secondary mb-0">
            Showing {policies.length} of {meta.total} active plans (full faceted discovery & backtracking engine arrive in Phases 6–7).
          </p>
        </div>
      </div>

      <div className="ss-card p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder="Search policy or provider..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={filters.type}
              onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value, page: 1 }))}
            >
              <option value="all">All Categories</option>
              <option value="health">Health Insurance</option>
              <option value="life">Life Insurance</option>
              <option value="car">Car Insurance</option>
            </select>
          </div>
          <div className="col-md-2">
            <select
              className="form-select"
              value={filters.riskLevel}
              onChange={(e) => setFilters((f) => ({ ...f, riskLevel: e.target.value, page: 1 }))}
            >
              <option value="all">Any Risk</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={filters.sortBy}
              onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value, page: 1 }))}
            >
              <option value="premium_asc">Premium: Low to High</option>
              <option value="premium_desc">Premium: High to Low</option>
              <option value="coverage_desc">Coverage: High to Low</option>
              <option value="coverage_asc">Coverage: Low to High</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {notice && <div className="alert alert-success py-2 small">{notice}</div>}
      <ErrorAlert message={error} onRetry={fetchPolicies} />

      {loading ? (
        <LoadingSpinner label="Loading policies..." />
      ) : policies.length === 0 ? (
        <EmptyState
          title="No matching policies"
          description="Try clearing your search or selecting a different insurance category."
          action={
            <button
              type="button"
              className="btn btn-ss-primary"
              onClick={() => setFilters({ search: '', type: 'all', riskLevel: 'all', sortBy: 'premium_asc', page: 1 })}
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="row g-4">
            {policies.map((p) => (
              <div className="col-md-6 col-lg-4" key={p._id}>
                <div className="ss-card p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <span className="badge bg-light text-dark border text-capitalize">{p.type}</span>
                      <span
                        className={`badge text-capitalize ${
                          p.riskLevel === 'high'
                            ? 'bg-danger-subtle text-danger'
                            : p.riskLevel === 'medium'
                              ? 'bg-warning-subtle text-warning-emphasis'
                              : 'bg-success-subtle text-success'
                        }`}
                      >
                        {p.riskLevel} risk
                      </span>
                    </div>
                    <h5 className="fw-bold mb-1">{p.name}</h5>
                    <div className="small text-secondary mb-3">{p.provider}</div>
                    <div className="row g-2 bg-light rounded-3 p-2 text-center mb-3">
                      <div className="col-6 border-end">
                        <div className="small text-secondary">Annual Premium*</div>
                        <div className="fw-bold text-ss-primary">{formatINR(p.premium)}</div>
                      </div>
                      <div className="col-6">
                        <div className="small text-secondary">Coverage</div>
                        <div className="fw-bold">{formatINR(p.coverage)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="small text-secondary mb-3">
                    Ages {p.minAge}–{p.maxAge} yrs • {p.durationYears} yr term
                  </div>
                  <div className="d-flex gap-2">
                    <Link to={`/policies/${p._id}`} className="btn btn-sm btn-outline-primary flex-fill">
                      Details
                    </Link>
                    <button
                      type="button"
                      className={`btn btn-sm flex-fill ${isSelected(p._id) ? 'btn-success' : 'btn-outline-dark'}`}
                      onClick={() => togglePolicy(p)}
                    >
                      {isSelected(p._id) ? 'Selected' : 'Compare'}
                    </button>
                    {user && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={async () => {
                          try {
                            await savedPolicyApi.save({ policyId: p._id });
                            setNotice(`Saved "${p.name}".`);
                          } catch (err) {
                            setError(getApiErrorMessage(err));
                          }
                        }}
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="d-flex justify-content-between align-items-center mt-4">
            <div className="small text-secondary">
              Page {meta.page} of {meta.totalPages} • *Indicative sample pricing
            </div>
            <div className="btn-group">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={meta.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
