import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { recommendationApi, comparisonApi } from '../../services/endpoints';
import { LoadingSpinner } from '../../components/common/UiFeedback';

export function HistoryPage() {
  const [recs, setRecs] = useState([]);
  const [comps, setComps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      recommendationApi.history({ limit: 25 }),
      comparisonApi.history({ limit: 25 }),
    ])
      .then(([r, c]) => {
        setRecs(r.data.data.recommendations);
        setComps(c.data.data.comparisons);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-4">Recommendation &amp; Comparison History</h2>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="ss-card p-4">
            <h5 className="fw-bold mb-3">Recommendation Snapshots</h5>
            {recs.length === 0 ? <p className="text-secondary mb-0">No recommendation runs yet.</p> : (
              <div className="list-group list-group-flush">
                {recs.map((r) => (
                  <Link key={r._id} to={`/recommendations/${r._id}`} className="list-group-item list-group-item-action px-0 d-flex justify-content-between">
                    <div>
                      <div className="fw-semibold text-capitalize">{r.category} — {r.mode} mode</div>
                      <div className="small text-secondary">{new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="text-end small">
                      <div className="badge bg-success-subtle text-success">{r.recommendedResults.length} matched</div>
                      <div className="text-secondary">{r.rejectedPolicies.length} rejected</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="ss-card p-4">
            <h5 className="fw-bold mb-3">Saved Comparisons</h5>
            {comps.length === 0 ? <p className="text-secondary mb-0">No comparisons saved yet.</p> : (
              <div className="list-group list-group-flush">
                {comps.map((c) => (
                  <div key={c._id} className="list-group-item px-0">
                    <div className="fw-semibold">{c.title}</div>
                    <div className="small text-secondary">{c.policyIds.length} policies • {new Date(c.createdAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
