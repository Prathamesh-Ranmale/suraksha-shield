import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminLogin(form);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Admin authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-3" style={{ background: 'linear-gradient(135deg, #00233d, #003358)' }}>
      <div className="ss-card p-4 p-md-5 w-100" style={{ maxWidth: '440px' }}>
        <span className="badge bg-danger-subtle text-danger mb-2">Restricted Portal</span>
        <h2 className="fw-bold text-ss-primary mb-1">Admin Sign In</h2>
        <p className="text-secondary small mb-4">Authorized administrators only. All actions are audit-logged.</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold" htmlFor="adminEmail">Admin Email</label>
            <input
              id="adminEmail"
              type="email"
              className="form-control"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="mb-4">
            <label className="form-label fw-semibold" htmlFor="adminPassword">Password</label>
            <input
              id="adminPassword"
              type="password"
              className="form-control"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-ss-primary w-100 py-2" disabled={submitting}>
            {submitting ? 'Verifying...' : 'Sign In to Admin Console'}
          </button>
        </form>

        <div className="text-center mt-4 small">
          <Link to="/" className="text-secondary text-decoration-none">
            ← Back to Public Site
          </Link>
        </div>
      </div>
    </div>
  );
}
