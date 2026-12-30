import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { recommendationApi, savedPolicyApi, triggerBlobDownload } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { useCompare } from '../../context/CompareContext';
import { LoadingSpinner, ErrorAlert, formatINR } from '../../components/common/UiFeedback';

export function RecommendationsPage() {
  const { id } = useParams();
  const { togglePolicy, isSelected } = useCompare();
  const [rec, setRec] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    recommendationApi
      .getById(id)
      .then((res) => setRec(res.data.data.recommendation))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadPdf = async () => {
    const res = await recommendationApi.downloadPdf(id);
    triggerBlobDownload(res.data, `recommendation-${id}.pdf`);
  };

  const handleSave = async (policyId) => {
    try {
      await savedPolicyApi.save({ policyId });
      setNotice('Policy saved to favourites.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading recommendation explanations..." />;
  if (error) return <div className="container py-5"><ErrorAlert message={error} /></div>;
  if (!rec) return null;

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Backtracking Recommendation Results</h2>
          <p className="text-secondary mb-0">
            Scanned {rec.algorithmMeta.totalScanned} • Candidates {rec.algorithmMeta.candidatesAfterPrefilter} • Branches explored {rec.algorithmMeta.branchesExplored} • Pruned {rec.algorithmMeta.branchesPruned} • {rec.algorithmMeta.executionTimeMs}ms
          </p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={handleDownloadPdf}>
            Download PDF Report
          </button>
          <Link to="/optimizer" className="btn btn-ss-primary">
            New Assessment
          </Link>
        </div>
      </div>

      {notice && <div className="alert alert-success py-2 small">{notice}</div>}

      <div className="ss-disclaimer mb-4">{rec.disclaimer}</div>

      <h4 className="fw-bold mb-3">Eligible Matches ({rec.recommendedResults.length})</h4>
      {rec.recommendedResults.length === 0 ? (
        <div className="ss-card p-4 mb-4 text-secondary">
          No policy satisfied all mandatory constraints. Review rejection reasons below and adjust your budget or coverage.
        </div>
      ) : (
        <div className="d-flex flex-column gap-3 mb-5">
          {rec.recommendedResults.map((item, idx) => (
            <div className="ss-card p-4" key={idx}>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                <div>
                  <span className="badge bg-success-subtle text-success me-2">Rank #{idx + 1}</span>
                  <span className="badge bg-primary-subtle text-primary">Score {item.score}/100</span>
                  <h5 className="fw-bold mt-2 mb-1">
                    {item.policySnapshots.map((p) => p.name).join(' + ')}
                  </h5>
                  <p className="small text-secondary mb-0">{item.summary}</p>
                </div>
                <div className="text-md-end">
                  <div className="small text-secondary">Annual Premium*</div>
                  <div className="fs-4 fw-bold text-ss-primary">{formatINR(item.totalPremium)}</div>
                  <div className="small text-secondary">Coverage: <strong>{formatINR(item.totalCoverage)}</strong></div>
                </div>
              </div>

              <div className="row g-2 mb-3 small">
                <div className="col-6 col-md-3"><div className="bg-light rounded p-2">Coverage fit: <strong>{item.scoreBreakdown.coverageSuitability}</strong></div></div>
                <div className="col-6 col-md-3"><div className="bg-light rounded p-2">Affordability: <strong>{item.scoreBreakdown.premiumAffordability}</strong></div></div>
                <div className="col-6 col-md-3"><div className="bg-light rounded p-2">Benefits fit: <strong>{item.scoreBreakdown.benefitsSuitability}</strong></div></div>
                <div className="col-6 col-md-3"><div className="bg-light rounded p-2">Preferences: <strong>{item.scoreBreakdown.customerPreferences}</strong></div></div>
              </div>

              <div className="d-flex flex-wrap gap-2 mb-3">
                {item.checks.map((c) => (
                  <span key={c.constraint} className={`badge ${c.passed ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'} border`} title={c.message}>
                    {c.passed ? '✓' : '!'} {c.constraint.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>

              <div className="d-flex flex-wrap gap-2">
                {item.policySnapshots.map((p) => (
                  <div key={p._id} className="d-flex gap-2">
                    <Link to={`/policies/${p._id}`} className="btn btn-sm btn-outline-primary">
                      Details: {p.name}
                    </Link>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => handleSave(p._id)}>
                      Save
                    </button>
                    <button type="button" className={`btn btn-sm ${isSelected(p._id) ? 'btn-success' : 'btn-outline-dark'}`} onClick={() => togglePolicy(p)}>
                      {isSelected(p._id) ? 'Selected' : 'Compare'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <h4 className="fw-bold mb-3">Rejected Candidates ({rec.rejectedPolicies.length})</h4>
      <div className="ss-card overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>Policy</th>
                <th>Provider</th>
                <th>Rejection Reason(s)</th>
              </tr>
            </thead>
            <tbody>
              {rec.rejectedPolicies.slice(0, 30).map((rej, i) => (
                <tr key={i}>
                  <td className="fw-semibold">{rej.policyName}</td>
                  <td>{rej.provider}</td>
                  <td className="text-danger">{rej.reasons.join(' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
