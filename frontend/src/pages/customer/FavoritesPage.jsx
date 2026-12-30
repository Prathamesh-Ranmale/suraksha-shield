import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { savedPolicyApi, triggerBlobDownload } from '../../services/endpoints';
import { useCompare } from '../../context/CompareContext';
import { LoadingSpinner, ErrorAlert, EmptyState, formatINR } from '../../components/common/UiFeedback';

export function FavoritesPage() {
  const { togglePolicy, isSelected } = useCompare();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await savedPolicyApi.list();
      setItems(res.data.data.savedPolicies);
    } catch {
      setError('Failed to load saved policies.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id) => {
    await savedPolicyApi.remove(id);
    load();
  };

  const downloadPdf = async () => {
    const res = await savedPolicyApi.downloadPdf();
    triggerBlobDownload(res.data, 'saved-policies.pdf');
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Saved Favourites</h2>
          <p className="text-secondary mb-0">Bookmark plans to compare and track updates over time.</p>
        </div>
        {items.length > 0 && (
          <button type="button" className="btn btn-outline-primary" onClick={downloadPdf}>
            Export PDF
          </button>
        )}
      </div>

      <ErrorAlert message={error} onRetry={load} />

      {items.length === 0 ? (
        <EmptyState title="No saved policies" description="Save any policy while browsing or reviewing recommendations." action={<Link to="/policies" className="btn btn-ss-primary">Browse Policies</Link>} />
      ) : (
        <div className="row g-3">
          {items.map((item) => {
            const p = item.policyId;
            if (!p) return null;
            return (
              <div className="col-md-6 col-lg-4" key={item._id}>
                <div className="ss-card p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    {item.hasPolicyUpdated && <span className="badge bg-warning text-dark mb-2">Policy Updated</span>}
                    <h5 className="fw-bold mb-1">{p.name}</h5>
                    <div className="small text-secondary mb-2">{p.provider} • <span className="text-capitalize">{p.type}</span></div>
                    <div className="small mb-3">Premium: <strong>{formatINR(p.premium)}</strong> • Cover: <strong>{formatINR(p.coverage)}</strong></div>
                  </div>
                  <div className="d-flex gap-2">
                    <Link to={`/policies/${p._id}`} className="btn btn-sm btn-outline-primary flex-fill">Details</Link>
                    <button type="button" className={`btn btn-sm flex-fill ${isSelected(p._id) ? 'btn-success' : 'btn-outline-dark'}`} onClick={() => togglePolicy(p)}>
                      {isSelected(p._id) ? 'Selected' : 'Compare'}
                    </button>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(item._id)}>Remove</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
