import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { adminApi } from '../../services/endpoints';
import { getApiErrorMessage } from '../../services/api';
import { LoadingSpinner, ErrorAlert } from '../../components/common/UiFeedback';

export function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .analytics()
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Computing analytics..." />;
  if (error) return <ErrorAlert message={error} />;

  return (
    <div>
      <h2 className="fw-bold mb-1">Recommendation &amp; Catalogue Analytics</h2>
      <p className="text-secondary mb-4">{data.disclaimer}</p>

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h6 className="fw-bold mb-3">Premium Distribution (Active Policies)</h6>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={data.premiumDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#003358" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h6 className="fw-bold mb-3">Searches by Category</h6>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={data.searchesByCategory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="searches" fill="#1e6b4c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h6 className="fw-bold mb-3">Monthly User Registrations</h6>
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <LineChart data={data.monthlyUserActivity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="users" stroke="#003358" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="ss-card p-4 h-100">
            <h6 className="fw-bold mb-3">Common Rejection Reasons</h6>
            {data.commonRejectionReasons.length === 0 ? (
              <p className="text-secondary small mb-0">Run recommendations to populate rejection analytics.</p>
            ) : (
              <ul className="list-group list-group-flush small">
                {data.commonRejectionReasons.map((r) => (
                  <li key={r.reason} className="list-group-item px-0 d-flex justify-content-between">
                    <span>{r.reason}</span>
                    <span className="badge bg-danger-subtle text-danger">{r.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
