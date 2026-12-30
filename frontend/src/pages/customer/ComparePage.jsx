import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import { comparisonApi, triggerBlobDownload } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { ErrorAlert, EmptyState, formatINR } from '../../components/common/UiFeedback';

export function ComparePage() {
  const { selected, removePolicy, clear } = useCompare();
  const [result, setResult] = useState(null);
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runComparison = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await comparisonApi.create({ policyIds: selected.map((s) => s._id) });
      setResult(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = async () => {
    if (!result?.comparison?._id) return;
    const res = await comparisonApi.downloadPdf(result.comparison._id);
    triggerBlobDownload(res.data, `comparison-${result.comparison._id}.pdf`);
  };

  return (
    <div className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Compare Policies (2–4 Plans)</h2>
          <p className="text-secondary mb-0">Side-by-side feature, waiting period, deductible, benefit, and exclusion comparison.</p>
        </div>
        <div className="d-flex gap-2">
          <div className="form-check form-switch align-self-center me-2">
            <input id="diffSwitch" type="checkbox" className="form-check-input" checked={highlightDiff} onChange={(e) => setHighlightDiff(e.target.checked)} />
            <label className="form-check-label small" htmlFor="diffSwitch">Highlight differences</label>
          </div>
          {result?.comparison?._id && (
            <button type="button" className="btn btn-outline-primary" onClick={downloadPdf}>
              Download PDF
            </button>
          )}
        </div>
      </div>

      <ErrorAlert message={error} />

      <div className="ss-card p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex flex-wrap gap-2">
          {selected.length === 0 ? (
            <span className="small text-secondary">No policies selected yet. Add 2–4 policies from Browse or Recommendations.</span>
          ) : (
            selected.map((p) => (
              <span key={p._id} className="badge bg-light text-dark border p-2 d-flex align-items-center gap-2">
                {p.name}
                <button type="button" className="btn-close btn-sm" style={{ fontSize: '0.6rem' }} onClick={() => removePolicy(p._id)} />
              </span>
            ))
          )}
        </div>
        <div className="d-flex gap-2">
          <Link to="/policies" className="btn btn-outline-secondary btn-sm">Add More</Link>
          {selected.length > 0 && <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => { clear(); setResult(null); }}>Clear</button>}
          <button type="button" className="btn btn-ss-primary btn-sm" disabled={selected.length < 2 || loading} onClick={runComparison}>
            {loading ? 'Comparing...' : 'Save & Compare'}
          </button>
        </div>
      </div>

      {!result ? (
        <EmptyState
          title="Ready to compare"
          description="Select 2 to 4 policies and click Save & Compare to generate a full side-by-side matrix and downloadable PDF."
          action={<Link to="/policies" className="btn btn-ss-primary">Browse Policies</Link>}
        />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-bordered align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: '170px' }}>Attribute</th>
                  {result.comparison.policySnapshots.map((p) => (
                    <th key={p._id} style={{ minWidth: '210px' }}>
                      <div className="fw-bold text-ss-primary">{p.name}</div>
                      <div className="text-secondary fw-normal">{p.provider}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Annual Premium*', key: 'premium', render: (p) => formatINR(p.premium) },
                  { label: 'Coverage Amount', key: 'coverage', render: (p) => formatINR(p.coverage) },
                  { label: 'Risk Classification', key: 'riskLevel', render: (p) => <span className="text-capitalize">{p.riskLevel}</span> },
                  { label: 'Duration (Years)', key: 'durationYears', render: (p) => `${p.durationYears} yr(s)` },
                  { label: 'Waiting Period', key: 'waitingPeriodDays', render: (p) => `${p.waitingPeriodDays} days` },
                  { label: 'Deductible', key: 'deductible', render: (p) => formatINR(p.deductible) },
                  { label: 'Age Eligibility', key: 'minAge', render: (p) => `${p.minAge}–${p.maxAge} yrs` },
                ].map((row) => (
                  <tr key={row.key} className={highlightDiff && result.differences?.[row.key] ? 'table-warning-subtle bg-warning bg-opacity-10' : ''}>
                    <td className="fw-semibold">{row.label}</td>
                    {result.comparison.policySnapshots.map((p) => (
                      <td key={p._id}>{row.render(p)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="fw-semibold">Benefits</td>
                  {result.comparison.policySnapshots.map((p) => (
                    <td key={p._id}>{(p.benefits || []).join(', ') || '—'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="fw-semibold">Exclusions</td>
                  {result.comparison.policySnapshots.map((p) => (
                    <td key={p._id}>{(p.exclusions || []).join(', ') || '—'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="fw-semibold">Claim Settlement Info</td>
                  {result.comparison.policySnapshots.map((p) => (
                    <td key={p._id}>
                      {p.claimSettlementInfo?.ratioPercent != null
                        ? `${p.claimSettlementInfo.ratioPercent}% (${p.claimSettlementInfo.reportingPeriod}, ${p.claimSettlementInfo.source})`
                        : 'Not recorded'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
