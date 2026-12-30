import { useEffect, useState } from 'react';
import { userApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../../components/common/UiFeedback';

export function ProfilePage() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState(null);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    userApi.getProfile().then((res) => {
      const u = res.data.data.user;
      setForm({
        firstName: u.firstName || '',
        lastName: u.lastName || '',
        phone: u.phone || '',
        notificationPreferences: u.notificationPreferences || { inApp: true, email: true, sms: false },
        consent: {
          sensitiveDataConsent: Boolean(u.consent?.sensitiveDataConsent),
          marketingConsent: Boolean(u.consent?.marketingConsent),
        },
      });
    });
  }, []);

  if (!form) return <LoadingSpinner />;

  const saveProfile = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await userApi.updateProfile(form);
      await refreshUser();
      setMsg('Profile and preferences saved.');
    } catch (error) {
      setErr(getApiErrorMessage(error));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await userApi.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      setMsg('Password changed successfully.');
    } catch (error) {
      setErr(getApiErrorMessage(error));
    }
  };

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-4">Profile &amp; Preferences</h2>
      {msg && <div className="alert alert-success py-2 small">{msg}</div>}
      {err && <div className="alert alert-danger py-2 small">{err}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <form onSubmit={saveProfile} className="ss-card p-4">
            <h5 className="fw-bold mb-3">Contact &amp; Consent Settings</h5>
            <div className="row g-3 mb-3">
              <div className="col-sm-6">
                <label className="form-label small fw-semibold">First Name</label>
                <input className="form-control" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold">Last Name</label>
                <input className="form-control" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Phone</label>
                <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <h6 className="fw-bold mt-4 mb-2">Notification Preferences</h6>
            <div className="form-check">
              <input id="prefInApp" type="checkbox" className="form-check-input" checked={form.notificationPreferences.inApp} onChange={(e) => setForm({ ...form, notificationPreferences: { ...form.notificationPreferences, inApp: e.target.checked } })} />
              <label className="form-check-label small" htmlFor="prefInApp">In-app notifications</label>
            </div>
            <div className="form-check">
              <input id="prefEmail" type="checkbox" className="form-check-input" checked={form.notificationPreferences.email} onChange={(e) => setForm({ ...form, notificationPreferences: { ...form.notificationPreferences, email: e.target.checked } })} />
              <label className="form-check-label small" htmlFor="prefEmail">Email alerts (when SMTP enabled)</label>
            </div>
            <div className="form-check mt-3">
              <input id="consentSens" type="checkbox" className="form-check-input" checked={form.consent.sensitiveDataConsent} onChange={(e) => setForm({ ...form, consent: { ...form.consent, sensitiveDataConsent: e.target.checked } })} />
              <label className="form-check-label small" htmlFor="consentSens">Consent to process optional health/risk details during requirement assessment</label>
            </div>
            <button type="submit" className="btn btn-ss-primary mt-4">Save Changes</button>
          </form>
        </div>

        <div className="col-lg-5">
          <form onSubmit={changePassword} className="ss-card p-4">
            <h5 className="fw-bold mb-3">Change Password</h5>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Current Password</label>
              <input type="password" className="form-control" required value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">New Password</label>
              <input type="password" className="form-control" required minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-outline-primary w-100">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
