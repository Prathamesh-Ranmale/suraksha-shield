import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(form);
      const from = location.state?.from?.pathname;
      if (user.role === 'admin') navigate(from || '/admin/dashboard', { replace: true });
      else navigate(from || '/policies', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="ss-card p-4 p-md-5">
            <h2 className="fw-bold text-ss-primary mb-1">Welcome Back</h2>
            <p className="text-secondary mb-4">Sign in to your Suraksha Shield account.</p>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="loginEmail">Email Address</label>
                <input
                  id="loginEmail"
                  type="email"
                  className="form-control"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="mb-4">
                <label className="form-label fw-semibold" htmlFor="loginPassword">Password</label>
                <input
                  id="loginPassword"
                  type="password"
                  className="form-control"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-ss-primary w-100 py-2" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="text-center mt-4 small text-secondary">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="fw-semibold text-ss-primary">
                Register here
              </Link>
              <div className="mt-2">
                <Link to="/admin/login" className="text-danger fw-semibold">
                  Admin Login Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
