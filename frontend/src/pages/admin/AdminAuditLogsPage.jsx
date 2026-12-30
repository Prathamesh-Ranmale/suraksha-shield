import { useEffect, useState, useCallback } from 'react';
import { adminApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.auditLogs({ limit: 50 });
      setLogs(res.data.data.logs);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h2 className="fw-bold mb-1">Audit Logs</h2>
      <p className="text-secondary mb-4">Immutable trail of authentication, policy, provider, and account actions.</p>
      <ErrorAlert message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Timestamp</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-4 text-secondary">
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id}>
                      <td>{new Date(log.createdAt).toLocaleString()}</td>
                      <td>
                        <div className="fw-semibold">{log.actorEmail || 'system'}</div>
                        <div className="text-secondary">{log.actorRole}</div>
                      </td>
                      <td><code className="text-ss-primary">{log.action}</code></td>
                      <td>
                        {log.entityType} {log.entityId ? `(${log.entityId})` : ''}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
