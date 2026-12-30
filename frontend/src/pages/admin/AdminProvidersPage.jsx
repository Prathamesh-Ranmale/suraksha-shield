import { useEffect, useState, useCallback } from 'react';
import { providerApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';

export function AdminProvidersPage() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', website: '', description: '', isVerified: false });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await providerApi.list({ limit: 100 });
      setProviders(res.data.data.providers);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await providerApi.create(form);
      setForm({ name: '', website: '', description: '', isVerified: false });
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const toggleActive = async (provider) => {
    try {
      if (provider.isActive) await providerApi.deactivate(provider._id);
      else await providerApi.update(provider._id, { isActive: true });
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <h2 className="fw-bold mb-1">Insurance Providers</h2>
      <p className="text-secondary mb-4">Manage insurers, verification badges, and active status.</p>

      <ErrorAlert message={error} onRetry={load} />

      <form onSubmit={handleCreate} className="ss-card p-4 mb-4">
        <h6 className="fw-bold mb-3">Add Provider</h6>
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Provider Name</label>
            <input type="text" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Official Website</label>
            <input type="url" className="form-control" placeholder="https://..." value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Description</label>
            <input type="text" className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="col-md-1">
            <div className="form-check mb-2">
              <input id="provVerified" type="checkbox" className="form-check-input" checked={form.isVerified} onChange={(e) => setForm({ ...form, isVerified: e.target.checked })} />
              <label className="form-check-label small" htmlFor="provVerified">Verified</label>
            </div>
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-ss-primary w-100">Add</button>
          </div>
        </div>
      </form>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Provider</th>
                  <th>Active Policies</th>
                  <th>Verification</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {providers.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="fw-semibold">{p.name}</div>
                      <div className="small text-secondary">{p.slug}</div>
                    </td>
                    <td>{p.activePolicyCount}</td>
                    <td>
                      {p.isVerified ? (
                        <span className="badge bg-success-subtle text-success">Verified</span>
                      ) : (
                        <span className="badge bg-light text-secondary border">Unverified</span>
                      )}
                    </td>
                    <td>
                      {p.isActive ? (
                        <span className="badge bg-success-subtle text-success">Active</span>
                      ) : (
                        <span className="badge bg-secondary-subtle text-secondary">Inactive</span>
                      )}
                    </td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => toggleActive(p)}>
                        {p.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
