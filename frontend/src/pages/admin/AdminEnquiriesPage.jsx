import { useEffect, useState, useCallback } from 'react';
import { enquiryApi } from '../../services/endpoints';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';
import { getApiErrorMessage } from '../../services/api';

const STATUSES = ['submitted', 'under_review', 'contacted', 'documents_requested', 'redirected_to_insurer', 'closed'];

export function AdminEnquiriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await enquiryApi.list({ limit: 50 });
      setItems(res.data.data.enquiries);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id, status) => {
    await enquiryApi.updateStatus(id, { status });
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <h2 className="fw-bold mb-1">Customer Enquiries</h2>
      <p className="text-secondary mb-4">Manage customer follow-up requests (triggers in-app status notifications).</p>
      <ErrorAlert message={error} onRetry={load} />
      <div className="ss-card overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>Customer</th>
                <th>Policy</th>
                <th>Consent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-4 text-secondary">No enquiries yet.</td></tr>
              ) : (
                items.map((e) => (
                  <tr key={e._id}>
                    <td>
                      <div className="fw-semibold">{e.contactEmail}</div>
                      <div className="text-secondary">{e.contactPhone}</div>
                    </td>
                    <td>{e.policyId?.name || 'Policy'}</td>
                    <td>{e.followUpConsent ? 'Yes' : 'No'}</td>
                    <td>
                      <select className="form-select form-select-sm" value={e.status} onChange={(ev) => updateStatus(e._id, ev.target.value)}>
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
