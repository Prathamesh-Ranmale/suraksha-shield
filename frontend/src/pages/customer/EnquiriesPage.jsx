import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { enquiryApi } from '../../services/endpoints';
import { LoadingSpinner, EmptyState } from '../../components/common/UiFeedback';

export function EnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    enquiryApi
      .list({ limit: 30 })
      .then((res) => setEnquiries(res.data.data.enquiries))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-1">My Policy Enquiries</h2>
      <p className="text-secondary mb-4">Track application assistance requests. Policies are issued solely by the respective insurer.</p>
      {enquiries.length === 0 ? (
        <EmptyState title="No enquiries submitted" description="Open any policy detail page to express interest or request guidance." action={<Link to="/policies" className="btn btn-ss-primary">Browse Policies</Link>} />
      ) : (
        <div className="d-flex flex-column gap-3">
          {enquiries.map((e) => (
            <div key={e._id} className="ss-card p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <h5 className="fw-bold mb-0">{e.policyId?.name || 'Policy'}</h5>
                  <div className="small text-secondary">{e.policyId?.provider} • Submitted {new Date(e.createdAt).toLocaleString()}</div>
                </div>
                <span className="badge bg-primary-subtle text-primary text-capitalize">{e.status.replace(/_/g, ' ')}</span>
              </div>
              {e.message && <p className="small mb-2">{e.message}</p>}
              {e.officialApplicationUrl && (
                <a href={e.officialApplicationUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary">
                  Open Official Insurer Link ↗
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
