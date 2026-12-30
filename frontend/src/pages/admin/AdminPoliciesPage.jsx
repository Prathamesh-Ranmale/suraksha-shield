import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { policyApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import {
  LoadingSpinner,
  ErrorAlert,
  StatusBadge,
  formatINR,
} from '../../components/common/UiFeedback';

export function AdminPoliciesPage() {
  const [policies, setPolicies] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [query, setQuery] = useState({ search: '', type: 'all', status: 'all', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [csvText, setCsvText] = useState('');
  const [showCsvModal, setShowCsvModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page: query.page, limit: 15, status: query.status };
      if (query.search.trim()) params.search = query.search.trim();
      if (query.type !== 'all') params.type = query.type;
      const res = await policyApi.list(params);
      setPolicies(res.data.data.policies);
      setMeta(res.data.meta);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load policies.'));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (id, nextStatus) => {
    setFeedback('');
    try {
      await policyApi.updateStatus(id, nextStatus);
      setFeedback(`Policy updated to "${nextStatus}".`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleArchive = async (id, name) => {
    if (!window.confirm(`Safely archive "${name}"? Historical recommendations will remain intact.`)) return;
    try {
      await policyApi.archive(id);
      setFeedback(`Archived "${name}".`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await policyApi.importCsv(csvText);
      const { createdCount, failedCount } = res.data.data;
      setFeedback(`CSV import complete: ${createdCount} created, ${failedCount} failed.`);
      setCsvText('');
      setShowCsvModal(false);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err, 'CSV import failed.'));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Manage Policies</h2>
          <p className="text-secondary mb-0">{meta.total} total policy records</p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={() => setShowCsvModal((v) => !v)}>
            Import CSV
          </button>
          <Link to="/admin/policies/new" className="btn btn-ss-primary">
            + Add Policy
          </Link>
        </div>
      </div>

      {feedback && <div className="alert alert-success py-2 small">{feedback}</div>}
      <ErrorAlert message={error} onRetry={load} />

      {showCsvModal && (
        <form onSubmit={handleCsvImport} className="ss-card p-4 mb-4">
          <h6 className="fw-bold mb-2">Bulk CSV Policy Import</h6>
          <p className="small text-secondary mb-2">
            Columns: <code>name,type,provider,premium,coverage,riskLevel,minAge,maxAge,durationYears</code>
          </p>
          <textarea
            className="form-control mb-3 font-monospace small"
            rows={5}
            required
            placeholder="name,type,provider,premium,coverage,riskLevel&#10;Demo Health Plan,health,Star Health,6000,500000,low"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />
          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-ss-primary btn-sm">Run Import</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowCsvModal(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="ss-card p-3 mb-3">
        <div className="row g-2">
          <div className="col-md-5">
            <input
              type="text"
              className="form-control"
              placeholder="Search name or provider..."
              value={query.search}
              onChange={(e) => setQuery((q) => ({ ...q, search: e.target.value, page: 1 }))}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={query.type}
              onChange={(e) => setQuery((q) => ({ ...q, type: e.target.value, page: 1 }))}
            >
              <option value="all">All Categories</option>
              <option value="health">Health</option>
              <option value="life">Life</option>
              <option value="car">Car</option>
            </select>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={query.status}
              onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Policy</th>
                  <th>Provider</th>
                  <th>Type</th>
                  <th>Premium</th>
                  <th>Coverage</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {policies.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="fw-semibold">{p.name}</div>
                      <div className="small text-secondary">v{p.version || 1} • Ages {p.minAge}–{p.maxAge}</div>
                    </td>
                    <td>{p.provider}</td>
                    <td className="text-capitalize">{p.type}</td>
                    <td>{formatINR(p.premium)}</td>
                    <td>{formatINR(p.coverage)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <Link to={`/admin/policies/${p._id}/edit`} className="btn btn-outline-primary">
                          Edit
                        </Link>
                        {p.status === 'active' ? (
                          <button
                            type="button"
                            className="btn btn-outline-warning"
                            onClick={() => handleStatusChange(p._id, 'inactive')}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-success"
                            onClick={() => handleStatusChange(p._id, 'active')}
                          >
                            Activate
                          </button>
                        )}
                        {p.status !== 'archived' && (
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => handleArchive(p._id, p.name)}
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 d-flex justify-content-between align-items-center border-top bg-light">
            <span className="small text-secondary">Page {meta.page} of {meta.totalPages}</span>
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={meta.page <= 1}
                onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
