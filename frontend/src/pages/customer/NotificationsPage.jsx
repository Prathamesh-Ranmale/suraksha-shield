import { useEffect, useState, useCallback } from 'react';
import { notificationApi } from '../../services/endpoints';
import { LoadingSpinner, EmptyState } from '../../components/common/UiFeedback';

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list({ limit: 30 });
      setItems(res.data.data.notifications);
      setUnread(res.data.data.unreadCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    await notificationApi.markRead(id);
    load();
  };

  const markAll = async () => {
    await notificationApi.markAllRead();
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Notifications</h2>
          <p className="text-secondary mb-0">{unread} unread message(s)</p>
        </div>
        {unread > 0 && <button type="button" className="btn btn-outline-primary btn-sm" onClick={markAll}>Mark All Read</button>}
      </div>

      {items.length === 0 ? (
        <EmptyState title="All caught up" description="You have no notifications right now." />
      ) : (
        <div className="d-flex flex-column gap-2">
          {items.map((n) => (
            <div key={n._id} className={`ss-card p-3 d-flex justify-content-between align-items-start gap-3 ${!n.isRead ? 'border-primary' : ''}`}>
              <div>
                <div className="fw-bold">{n.title} {!n.isRead && <span className="badge bg-primary ms-1">New</span>}</div>
                <p className="small text-secondary mb-1">{n.message}</p>
                <div className="small text-muted">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              {!n.isRead && (
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => markRead(n._id)}>
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
