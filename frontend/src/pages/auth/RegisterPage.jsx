import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    privacyAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/policies', { replace: true });
    } catch (err) {
      const details = err?.response?.data?.error?.details;
      setError(
        details?.length
          ? details.map((d) => `${d.field}: ${d.message}`).join(' • ')
          : getApiErrorMessage(err, 'Registration failed.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-6">
          <div className="ss-card p-4 p-md-5">
            <h2 className="fw-bold text-ss-primary mb-1">Create Your Account</h2>
            <p className="text-secondary mb-4">Get personalized backtracking-based insurance recommendations.</p>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label className="form-label fw-semibold" htmlFor="regFirst">First Name</label>
                  <input
                    id="regFirst"
                    type="text"
                    className="form-control"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label fw-semibold" htmlFor="regLast">Last Name</label>
                  <input
                    id="regLast"
                    type="text"
                    className="form-control"
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="regEmail">Email Address</label>
                <input
                  id="regEmail"
                  type="email"
                  className="form-control"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="regPhone">Phone (optional)</label>
                <input
                  id="regPhone"
                  type="tel"
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="regPassword">Password</label>
                <input
                  id="regPassword"
                  type="password"
                  className="form-control"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <div className="form-text">Minimum 8 characters with at least one letter and one number.</div>
              </div>
              <div className="form-check mb-4">
                <input
                  id="regPrivacy"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.privacyAccepted}
                  onChange={(e) => setForm({ ...form, privacyAccepted: e.target.checked })}
                />
                <label className="form-check-label small text-secondary" htmlFor="regPrivacy">
                  I agree to the privacy notice for processing my insurance preferences.
                </label>
              </div>
              <button type="submit" className="btn btn-ss-primary w-100 py-2" disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div className="text-center mt-4 small text-secondary">
              Already registered?{' '}
              <Link to="/login" className="fw-semibold text-ss-primary">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
