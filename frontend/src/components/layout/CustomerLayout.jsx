import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';

export function CustomerLayout() {
  const { user, isAdmin, logout } = useAuth();
  const { selected, clear } = useCompare();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <nav className="navbar navbar-expand-lg ss-navbar sticky-top py-3">
        <div className="container">
          <Link className="navbar-brand fw-bold font-headline text-ss-primary fs-4" to="/">
            Suraksha Shield
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNav"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="mainNav">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1 small">
              <li className="nav-item"><NavLink className="nav-link fw-medium" to="/policies">Policies</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link fw-medium" to="/documents">Documents</NavLink></li>
              {user && (
                <>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/dashboard">Dashboard</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-semibold text-ss-primary" to="/optimizer">Optimizer</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/compare">Compare{selected.length > 0 ? ` (${selected.length})` : ''}</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/favorites">Saved</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/history">History</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/assistant">Assistant</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/enquiries">Enquiries</NavLink></li>
                  <li className="nav-item"><NavLink className="nav-link fw-medium" to="/notifications">Alerts</NavLink></li>
                </>
              )}
              {isAdmin && (
                <li className="nav-item"><NavLink className="nav-link fw-semibold text-danger" to="/admin/dashboard">Admin</NavLink></li>
              )}
            </ul>
            <div className="d-flex align-items-center gap-2">
              {user ? (
                <>
                  <Link className="btn btn-outline-secondary btn-sm" to="/profile">{user.firstName}</Link>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={handleLogout}>Logout</button>
                </>
              ) : (
                <>
                  <Link className="btn btn-outline-primary btn-sm px-3" to="/login">Sign In</Link>
                  <Link className="btn btn-ss-primary btn-sm px-3" to="/register">Register</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1">
        <Outlet />
      </main>

      {selected.length > 0 && (
        <div className="position-fixed bottom-0 start-50 translate-middle-x mb-3 bg-white border shadow-lg rounded-pill px-4 py-2 d-flex align-items-center gap-3" style={{ zIndex: 1050 }}>
          <span className="small fw-semibold">{selected.length}/4 selected for comparison</span>
          <Link to="/compare" className="btn btn-ss-primary btn-sm rounded-pill px-3">Compare Now</Link>
          <button type="button" className="btn btn-outline-secondary btn-sm rounded-pill" onClick={clear}>Clear</button>
        </div>
      )}

      <footer className="bg-white border-top py-4 mt-5">
        <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 small text-secondary">
          <div>
            <strong className="text-ss-primary">Suraksha Shield</strong> — Insurance Policy Selection Optimizer
          </div>
          <div>
            Indicative demonstration pricing only. Recommendations do not guarantee acceptance or issuance.
          </div>
        </div>
      </footer>
    </div>
  );
}
