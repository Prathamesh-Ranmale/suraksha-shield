import { useEffect, useState, useCallback } from 'react';
import { adminApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.users({ limit: 50 });
      setUsers(res.data.data.users);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (user) => {
    setError('');
    try {
      await adminApi.updateUserStatus(user._id, !user.isActive);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <h2 className="fw-bold mb-1">Customers &amp; Users</h2>
      <p className="text-secondary mb-4">View registered accounts and safely activate or suspend access.</p>
      <ErrorAlert message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="ss-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="fw-semibold">{u.firstName} {u.lastName}</td>
                    <td>{u.email}</td>
                    <td><span className="badge bg-light text-dark border text-capitalize">{u.role}</span></td>
                    <td>
                      {u.isActive ? (
                        <span className="badge bg-success-subtle text-success">Active</span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger">Suspended</span>
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className={`btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => toggleStatus(u)}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
