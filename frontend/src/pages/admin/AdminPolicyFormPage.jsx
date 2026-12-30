import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { policyApi, providerApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';

const EMPTY_FORM = {
  name: '',
  type: 'health',
  provider: '',
  providerId: '',
  description: '',
  premium: '',
  coverage: '',
  riskLevel: 'low',
  minAge: 18,
  maxAge: 65,
  durationYears: 1,
  waitingPeriodDays: 30,
  deductible: 0,
  status: 'active',
  pricingBasis: 'indicative_sample',
  quoteSource: 'Demonstration sample pricing — not a guaranteed customer quotation',
  officialUrl: '',
};

export function AdminPolicyFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    providerApi
      .list({ limit: 100 })
      .then((res) => setProviders(res.data.data.providers))
      .catch(() => {});

    if (isEdit) {
      policyApi
        .getById(id)
        .then((res) => {
          const p = res.data.data.policy;
          setForm({
            name: p.name || '',
            type: p.type || 'health',
            provider: p.provider || '',
            providerId: p.providerId?._id || '',
            description: p.description || '',
            premium: p.premium ?? '',
            coverage: p.coverage ?? '',
            riskLevel: p.riskLevel || 'low',
            minAge: p.minAge ?? 18,
            maxAge: p.maxAge ?? 65,
            durationYears: p.durationYears ?? 1,
            waitingPeriodDays: p.waitingPeriodDays ?? 0,
            deductible: p.deductible ?? 0,
            status: p.status || 'active',
            pricingBasis: p.pricingBasis || 'indicative_sample',
            quoteSource: p.quoteSource || '',
            officialUrl: p.officialUrl || '',
          });
        })
        .catch((err) => setError(getApiErrorMessage(err, 'Failed to load policy.')))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        premium: Number(form.premium),
        coverage: Number(form.coverage),
        minAge: Number(form.minAge),
        maxAge: Number(form.maxAge),
        durationYears: Number(form.durationYears),
        waitingPeriodDays: Number(form.waitingPeriodDays),
        deductible: Number(form.deductible),
        providerId: form.providerId || null,
      };
      if (isEdit) {
        await policyApi.update(id, payload);
      } else {
        await policyApi.create(payload);
      }
      navigate('/admin/policies');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save policy.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">{isEdit ? 'Edit Policy' : 'Add New Policy'}</h2>
        <Link to="/admin/policies" className="btn btn-outline-secondary">
          Cancel
        </Link>
      </div>

      <ErrorAlert message={error} />

      <form onSubmit={handleSubmit} className="ss-card p-4 p-md-5">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Policy Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Category</label>
            <select
              className="form-select"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="health">Health Insurance</option>
              <option value="life">Life Insurance</option>
              <option value="car">Car Insurance</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Status</label>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="col-md-6">
            <label className="form-label fw-semibold">Provider</label>
            <select
              className="form-select"
              value={form.providerId}
              onChange={(e) => {
                const selected = providers.find((p) => p._id === e.target.value);
                setForm({
                  ...form,
                  providerId: e.target.value,
                  provider: selected ? selected.name : form.provider,
                });
              }}
            >
              <option value="">-- Select or type below --</option>
              {providers.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Provider Display Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
            />
          </div>

          <div className="col-md-4">
            <label className="form-label fw-semibold">Annual Premium (₹)</label>
            <input
              type="number"
              min="0"
              className="form-control"
              required
              value={form.premium}
              onChange={(e) => setForm({ ...form, premium: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Coverage Amount (₹)</label>
            <input
              type="number"
              min="1"
              className="form-control"
              required
              value={form.coverage}
              onChange={(e) => setForm({ ...form, coverage: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Risk Classification</label>
            <select
              className="form-select"
              value={form.riskLevel}
              onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="col-md-3">
            <label className="form-label fw-semibold">Min Age</label>
            <input type="number" min="0" max="120" className="form-control" value={form.minAge} onChange={(e) => setForm({ ...form, minAge: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Max Age</label>
            <input type="number" min="0" max="120" className="form-control" value={form.maxAge} onChange={(e) => setForm({ ...form, maxAge: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label fw-semibold">Duration (Yrs)</label>
            <input type="number" min="1" className="form-control" value={form.durationYears} onChange={(e) => setForm({ ...form, durationYears: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label fw-semibold">Waiting (Days)</label>
            <input type="number" min="0" className="form-control" value={form.waitingPeriodDays} onChange={(e) => setForm({ ...form, waitingPeriodDays: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label fw-semibold">Deductible (₹)</label>
            <input type="number" min="0" className="form-control" value={form.deductible} onChange={(e) => setForm({ ...form, deductible: e.target.value })} />
          </div>

          <div className="col-md-4">
            <label className="form-label fw-semibold">Pricing Basis</label>
            <select
              className="form-select"
              value={form.pricingBasis}
              onChange={(e) => setForm({ ...form, pricingBasis: e.target.value })}
            >
              <option value="indicative_sample">Indicative Sample</option>
              <option value="provider_published_rate">Provider Published Rate</option>
              <option value="manual_admin_entry">Manual Admin Entry</option>
              <option value="verified_api_quote">Verified API Quote</option>
            </select>
          </div>
          <div className="col-md-8">
            <label className="form-label fw-semibold">Quote Source / Verification Note</label>
            <input type="text" className="form-control" value={form.quoteSource} onChange={(e) => setForm({ ...form, quoteSource: e.target.value })} />
          </div>

          <div className="col-12">
            <label className="form-label fw-semibold">Description</label>
            <textarea className="form-control" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="col-12 pt-2">
            <button type="submit" className="btn btn-ss-primary px-4 py-2" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update Policy' : 'Create Policy'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
