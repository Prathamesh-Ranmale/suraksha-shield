import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { policyApi, savedPolicyApi, enquiryApi, documentApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert, formatINR } from '../../components/common/UiFeedback';

export function PolicyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { togglePolicy, isSelected } = useCompare();
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [enquiryForm, setEnquiryForm] = useState({
    contactEmail: user?.email || '',
    contactPhone: user?.phone || '',
    message: '',
    followUpConsent: false,
  });

  useEffect(() => {
    policyApi
      .getById(id)
      .then((res) => setPolicy(res.data.data.policy))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    setMsg('');
    try {
      await savedPolicyApi.save({ policyId: policy._id });
      setMsg('Saved to your favourites.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleEnquiry = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await enquiryApi.create({ policyId: policy._id, ...enquiryForm });
      setMsg('Enquiry submitted! Track updates under Enquiries.');
      setEnquiryForm({ ...enquiryForm, message: '', followUpConsent: false });
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error && !policy) return <div className="container py-5"><ErrorAlert message={error} /></div>;
  if (!policy) return null;

  return (
    <div className="container py-5">
      <div className="mb-3">
        <Link to="/policies" className="text-decoration-none small text-secondary">← Back to Policies</Link>
      </div>
      {msg && <div className="alert alert-success py-2 small">{msg}</div>}
      <ErrorAlert message={error} />

      <div className="ss-card p-4 p-md-5 mb-4">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
          <div>
            <span className="badge bg-light text-dark border text-capitalize me-2">{policy.type}</span>
            <span className="badge bg-primary-subtle text-primary">{policy.provider}</span>
            <h2 className="fw-bold mt-2 mb-1">{policy.name}</h2>
            <p className="text-secondary mb-0">{policy.description || 'Indicative policy summary for discovery and comparison.'}</p>
          </div>
          <div className="d-flex gap-2">
            {user && <button type="button" className="btn btn-outline-primary" onClick={handleSave}>Save Favourite</button>}
            <button type="button" className={`btn ${isSelected(policy._id) ? 'btn-success' : 'btn-ss-primary'}`} onClick={() => togglePolicy(policy)}>
              {isSelected(policy._id) ? 'Added to Compare' : 'Add to Compare'}
            </button>
          </div>
        </div>

        <div className="row g-3 mb-4 text-center">
          <div className="col-6 col-md-3"><div className="bg-light p-3 rounded-3"><div className="small text-secondary">Indicative Premium*</div><div className="fs-4 fw-bold text-ss-primary">{formatINR(policy.premium)}/yr</div></div></div>
          <div className="col-6 col-md-3"><div className="bg-light p-3 rounded-3"><div className="small text-secondary">Coverage</div><div className="fs-4 fw-bold">{formatINR(policy.coverage)}</div></div></div>
          <div className="col-6 col-md-3"><div className="bg-light p-3 rounded-3"><div className="small text-secondary">Entry Ages</div><div className="fs-5 fw-bold">{policy.minAge}–{policy.maxAge} yrs</div></div></div>
          <div className="col-6 col-md-3"><div className="bg-light p-3 rounded-3"><div className="small text-secondary">Waiting / Deductible</div><div className="fs-6 fw-bold">{policy.waitingPeriodDays}d / {formatINR(policy.deductible)}</div></div></div>
        </div>

        <div className="row g-4">
          <div className="col-md-4">
            <h6 className="fw-bold text-ss-primary">Included Benefits</h6>
            <ul className="small text-secondary ps-3">
              {(policy.benefits || []).length ? policy.benefits.map((b) => <li key={b._id}><strong>{b.title}</strong> — {b.description}</li>) : <li>None recorded yet.</li>}
            </ul>
          </div>
          <div className="col-md-4">
            <h6 className="fw-bold text-danger">Exclusions</h6>
            <ul className="small text-secondary ps-3">
              {(policy.exclusions || []).length ? policy.exclusions.map((e) => <li key={e._id}><strong>{e.title}</strong> — {e.description}</li>) : <li>Verify official policy wording.</li>}
            </ul>
          </div>
          <div className="col-md-4">
            <h6 className="fw-bold">Official Documents &amp; Source</h6>
            <p className="small text-secondary mb-2">Pricing basis: <strong>{policy.pricingBasis}</strong></p>
            {(policy.documents || []).filter((d) => d.isActive !== false).map((d) => (
              <a key={d._id} href={documentApi.downloadUrl(policy._id, d._id)} className="btn btn-sm btn-outline-secondary d-block mb-2 text-start">
                Download: {d.title}
              </a>
            ))}
            {policy.officialUrl && (
              <a href={policy.officialUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-link px-0">
                Open Official Insurer Link ↗
              </a>
            )}
          </div>
        </div>
      </div>

      {user && (
        <form onSubmit={handleEnquiry} className="ss-card p-4">
          <h5 className="fw-bold mb-2">Submit Policy Enquiry</h5>
          <p className="small text-secondary">Suraksha Shield assists with discovery and enquiries — it does not issue policies directly.</p>
          <div className="row g-3">
            <div className="col-md-6">
              <input type="email" required className="form-control" placeholder="Contact email" value={enquiryForm.contactEmail} onChange={(e) => setEnquiryForm({ ...enquiryForm, contactEmail: e.target.value })} />
            </div>
            <div className="col-md-6">
              <input type="tel" className="form-control" placeholder="Contact phone (optional)" value={enquiryForm.contactPhone} onChange={(e) => setEnquiryForm({ ...enquiryForm, contactPhone: e.target.value })} />
            </div>
            <div className="col-12">
              <textarea className="form-control" rows={2} placeholder="Questions about this plan..." value={enquiryForm.message} onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })} />
            </div>
            <div className="col-12">
              <div className="form-check">
                <input id="enqConsent" type="checkbox" className="form-check-input" checked={enquiryForm.followUpConsent} onChange={(e) => setEnquiryForm({ ...enquiryForm, followUpConsent: e.target.checked })} />
                <label className="form-check-label small" htmlFor="enqConsent">I give consent to be contacted regarding this policy enquiry.</label>
              </div>
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-ss-primary">Submit Enquiry</button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
