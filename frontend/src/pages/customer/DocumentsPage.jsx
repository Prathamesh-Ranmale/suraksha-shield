import { useEffect, useState } from 'react';
import { documentApi } from '../../services/endpoints';
import { LoadingSpinner, EmptyState } from '../../components/common/UiFeedback';

export function DocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    documentApi
      .list()
      .then((res) => setDocs(res.data.data.documents))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-1">Policy Documents</h2>
      <p className="text-secondary mb-4">Official brochures, terms, product information documents, and wording uploaded by admins.</p>
      {docs.length === 0 ? (
        <EmptyState title="No documents uploaded yet" description="Administrators can upload policy brochures and wordings from the Admin Console." />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Document</th>
                  <th>Policy</th>
                  <th>Type</th>
                  <th>Version</th>
                  <th className="text-end">Download</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.documentId}>
                    <td className="fw-semibold">{d.title}</td>
                    <td>{d.policyName} <span className="text-secondary">({d.provider})</span></td>
                    <td className="text-capitalize">{d.documentType.replace(/_/g, ' ')}</td>
                    <td>v{d.version}</td>
                    <td className="text-end">
                      <a href={documentApi.downloadUrl(d.policyId, d.documentId)} className="btn btn-sm btn-outline-primary">Download</a>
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
