export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-secondary">
      <div className="spinner-border text-primary mb-2" role="status" />
      <span className="small">{label}</span>
    </div>
  );
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-danger d-flex justify-content-between align-items-center rounded-3" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="ss-card text-center p-5">
      <h5 className="fw-bold mb-2">{title}</h5>
      <p className="text-secondary mb-3">{description}</p>
      {action}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    active: 'bg-success-subtle text-success border border-success-subtle',
    inactive: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
    archived: 'bg-secondary-subtle text-secondary border border-secondary-subtle',
    draft: 'bg-info-subtle text-info-emphasis border border-info-subtle',
  };
  return (
    <span className={`badge text-capitalize px-2 py-1 ${styles[status] || 'bg-light text-dark border'}`}>
      {status}
    </span>
  );
}

export function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}
