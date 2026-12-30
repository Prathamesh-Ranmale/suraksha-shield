import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { recommendationApi, policyApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { ErrorAlert } from '../../components/common/UiFeedback';

export function RequirementFormPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    category: 'health',
    budget: 12000,
    requiredCoverage: 500000,
    riskPreference: 'any',
    preferredProvider: '',
    paymentFrequency: 'annual',
    age: 30,
    mode: 'single',
    desiredBenefitsText: '',
    sensitiveDataConsent: false,
    // Category-specific dynamic fields
    familyMembers: 2,
    planStyle: 'individual',
    preExisting: 'none',
    annualIncome: 800000,
    dependants: 2,
    policyDuration: 20,
    lifePolicyType: 'term',
    vehicleMake: '',
    vehicleModel: '',
    manufacturingYear: 2022,
    vehicleUsage: 'personal',
    carCoverType: 'comprehensive',
    addOnPreferences: '',
  });

  useEffect(() => {
    policyApi.filters().then((res) => setProviders(res.data.data.providers || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let categoryDetails = {};
      if (form.category === 'health') {
        categoryDetails = {
          familyMembers: Number(form.familyMembers),
          planStyle: form.planStyle,
          preExistingCondition: form.sensitiveDataConsent ? form.preExisting : 'not_disclosed',
        };
      } else if (form.category === 'life') {
        categoryDetails = {
          annualIncome: Number(form.annualIncome),
          dependants: Number(form.dependants),
          policyDuration: Number(form.policyDuration),
          lifePolicyType: form.lifePolicyType,
        };
      } else if (form.category === 'car') {
        categoryDetails = {
          vehicleMake: form.vehicleMake,
          vehicleModel: form.vehicleModel,
          manufacturingYear: Number(form.manufacturingYear),
          vehicleUsage: form.vehicleUsage,
          carCoverType: form.carCoverType,
          addOnPreferences: form.addOnPreferences,
        };
      }

      const payload = {
        category: form.category,
        budget: Number(form.budget),
        requiredCoverage: Number(form.requiredCoverage),
        riskPreference: form.riskPreference,
        preferredProviders: form.preferredProvider ? [form.preferredProvider] : [],
        paymentFrequency: form.paymentFrequency,
        age: form.age === '' ? null : Number(form.age),
        desiredBenefits: form.desiredBenefitsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        mode: form.mode,
        sensitiveDataConsent: form.sensitiveDataConsent,
        categoryDetails,
      };

      const { data } = await recommendationApi.create(payload);
      navigate(`/recommendations/${data.data.recommendation._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not run optimization engine.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="mb-4">
            <h2 className="fw-bold mb-1">Insurance Requirement Assessment</h2>
            <p className="text-secondary mb-0">
              Powered by our recursive <strong>Backtracking Recommendation Engine</strong>. Only relevant fields are shown for your selected category.
            </p>
          </div>

          <ErrorAlert message={error} />

          <form onSubmit={handleSubmit} className="ss-card p-4 p-md-5">
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <label className="form-label fw-semibold">Insurance Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="health">Health Insurance</option>
                  <option value="life">Life Insurance</option>
                  <option value="car">Car Insurance</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Annual Budget (₹)</label>
                <input type="number" min="0" className="form-control" required value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Required Coverage (₹)</label>
                <input type="number" min="0" className="form-control" required value={form.requiredCoverage} onChange={(e) => setForm({ ...form, requiredCoverage: e.target.value })} />
              </div>

              <div className="col-md-4">
                <label className="form-label fw-semibold">Your Age</label>
                <input type="number" min="0" max="120" className="form-control" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Risk Preference</label>
                <select className="form-select" value={form.riskPreference} onChange={(e) => setForm({ ...form, riskPreference: e.target.value })}>
                  <option value="any">Any Risk Level</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label fw-semibold">Preferred Provider (Optional)</label>
                <select className="form-select" value={form.preferredProvider} onChange={(e) => setForm({ ...form, preferredProvider: e.target.value })}>
                  <option value="">No preference</option>
                  {providers.map((p) => (
                    <option key={p._id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-semibold">Desired Benefits (comma-separated)</label>
                <input type="text" className="form-control" placeholder="e.g. cashless, daycare" value={form.desiredBenefitsText} onChange={(e) => setForm({ ...form, desiredBenefitsText: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-semibold">Selection Mode (Backtracking)</label>
                <select className="form-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
                  <option value="single">Single Best Policy (Default)</option>
                  <option value="portfolio">Compatible Policy Combination (Portfolio)</option>
                </select>
              </div>
            </div>

            <div className="bg-light border rounded-4 p-4 mb-4">
              <h6 className="fw-bold text-ss-primary text-capitalize mb-3">{form.category} Insurance Details</h6>

              {form.category === 'health' && (
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Family Members</label>
                    <input type="number" min="1" max="15" className="form-control" value={form.familyMembers} onChange={(e) => setForm({ ...form, familyMembers: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Plan Type</label>
                    <select className="form-select" value={form.planStyle} onChange={(e) => setForm({ ...form, planStyle: e.target.value })}>
                      <option value="individual">Individual</option>
                      <option value="family_floater">Family Floater</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Pre-existing Condition (Optional)</label>
                    <select className="form-select" disabled={!form.sensitiveDataConsent} value={form.preExisting} onChange={(e) => setForm({ ...form, preExisting: e.target.value })}>
                      <option value="none">None disclosed</option>
                      <option value="minor">Minor condition</option>
                      <option value="major">Major condition</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input id="healthConsent" type="checkbox" className="form-check-input" checked={form.sensitiveDataConsent} onChange={(e) => setForm({ ...form, sensitiveDataConsent: e.target.checked })} />
                      <label className="form-check-label small text-secondary" htmlFor="healthConsent">
                        I consent to optionally storing my pre-existing condition flag with this assessment snapshot.
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {form.category === 'life' && (
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Annual Income (₹)</label>
                    <input type="number" min="0" className="form-control" value={form.annualIncome} onChange={(e) => setForm({ ...form, annualIncome: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Dependants</label>
                    <input type="number" min="0" max="15" className="form-control" value={form.dependants} onChange={(e) => setForm({ ...form, dependants: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Preferred Duration (Yrs)</label>
                    <input type="number" min="1" max="60" className="form-control" value={form.policyDuration} onChange={(e) => setForm({ ...form, policyDuration: e.target.value })} />
                  </div>
                </div>
              )}

              {form.category === 'car' && (
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Vehicle Make</label>
                    <input type="text" className="form-control" placeholder="e.g. Hyundai" value={form.vehicleMake} onChange={(e) => setForm({ ...form, vehicleMake: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Vehicle Model</label>
                    <input type="text" className="form-control" placeholder="e.g. i20" value={form.vehicleModel} onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Manufacturing Year</label>
                    <input type="number" min="1990" max="2027" className="form-control" value={form.manufacturingYear} onChange={(e) => setForm({ ...form, manufacturingYear: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Cover Preference</label>
                    <select className="form-select" value={form.carCoverType} onChange={(e) => setForm({ ...form, carCoverType: e.target.value })}>
                      <option value="comprehensive">Comprehensive</option>
                      <option value="third_party">Third-Party</option>
                    </select>
                  </div>
                  <div className="col-md-8">
                    <label className="form-label small fw-semibold">Desired Add-ons</label>
                    <input type="text" className="form-control" placeholder="e.g. Zero Depreciation, Roadside Assistance" value={form.addOnPreferences} onChange={(e) => setForm({ ...form, addOnPreferences: e.target.value })} />
                  </div>
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-ss-primary btn-lg w-100" disabled={submitting}>
              {submitting ? 'Running Backtracking Engine...' : 'Generate Recommendations'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
