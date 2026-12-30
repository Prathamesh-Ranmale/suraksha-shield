import { useState } from 'react';
import { adminApi, triggerBlobDownload } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';

export function AdminReportsPage() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const download = async (type, format, fileName) => {
    setError('');
    try {
      const res = await adminApi.downloadReport(type, format);
      triggerBlobDownload(res.data, fileName);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const broadcast = async (e) => {
    e.preventDefault();
    setStatus('');
    setError('');
    try {
      const res = await adminApi.broadcast({ title, message });
      setStatus(res.data.message);
      setTitle('');
      setMessage('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <h2 className="fw-bold mb-1">Reports &amp; Announcements</h2>
      <p className="text-secondary mb-4">Export CSV/PDF governance reports and send in-app announcements to active customers.</p>
      {status && <div className="alert alert-success py-2 small">{status}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Export Reports</h5>
            <div className="d-grid gap-2">
              <button type="button" className="btn btn-outline-primary text-start" onClick={() => download('catalogue', 'csv', 'policy-catalogue.csv')}>Policy Catalogue (CSV)</button>
              <button type="button" className="btn btn-outline-primary text-start" onClick={() => download('catalogue', 'pdf', 'policy-catalogue.pdf')}>Policy Catalogue (PDF)</button>
              <button type="button" className="btn btn-outline-primary text-start" onClick={() => download('providers', 'csv', 'providers-report.csv')}>Providers Report (CSV)</button>
              <button type="button" className="btn btn-outline-primary text-start" onClick={() => download('customers', 'csv', 'customers-report.csv')}>Customers Activity Report (CSV)</button>
              <button type="button" className="btn btn-outline-primary text-start" onClick={() => download('enquiries', 'csv', 'enquiries-report.csv')}>Enquiries Report (CSV)</button>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <form onSubmit={broadcast} className="ss-card p-4 h-100">
            <h5 className="fw-bold mb-3">Broadcast In-App Announcement</h5>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Title</label>
              <input className="form-control" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Message</label>
              <textarea className="form-control" rows={3} required value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-ss-primary">Send Announcement</button>
          </form>
        </div>
      </div>
    </div>
  );
}
