import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Overview' },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/policies', label: 'Policies' },
  { to: '/admin/policies/new', label: 'Add Policy' },
  { to: '/admin/providers', label: 'Providers' },
  { to: '/admin/users', label: 'Customers & Users' },
  { to: '/admin/enquiries', label: 'Enquiries' },
  { to: '/admin/reports', label: 'Reports & Broadcast' },
  { to: '/admin/audit-logs', label: 'Audit Logs' },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="d-flex flex-column flex-lg-row min-vh-100">
      <aside className="ss-sidebar p-3 d-flex flex-column justify-content-between">
        <div>
          <Link to="/admin/dashboard" className="text-white text-decoration-none d-block px-2 py-2 mb-3">
            <div className="fw-bold font-headline fs-5">Suraksha Shield</div>
            <div className="small text-white-50">Admin Governance Console</div>
          </Link>
          <nav className="d-flex flex-column gap-1">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin/policies'}
                className={({ isActive }) => `ss-sidebar-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-top border-light border-opacity-25 pt-3 mt-4 px-2">
          <div className="small text-white-50 mb-1">Signed in as</div>
          <div className="small fw-semibold text-white text-truncate mb-3">{user?.email}</div>
          <div className="d-flex gap-2">
            <Link to="/" className="btn btn-outline-light btn-sm flex-fill">
              Public Site
            </Link>
            <button type="button" className="btn btn-danger btn-sm flex-fill" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-grow-1 p-3 p-md-4 p-xl-5 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
