import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function CustomerLayout() {
  const { user, isAdmin, logout } = useAuth();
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
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-2">
              <li className="nav-item">
                <NavLink className="nav-link fw-medium" to="/">
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link fw-medium" to="/policies">
                  Browse Policies
                </NavLink>
              </li>
              {isAdmin && (
                <li className="nav-item">
                  <NavLink className="nav-link fw-semibold text-ss-primary" to="/admin/dashboard">
                    Admin Console
                  </NavLink>
                </li>
              )}
            </ul>
            <div className="d-flex align-items-center gap-2">
              {user ? (
                <>
                  <span className="small text-secondary d-none d-md-inline me-2">
                    Hi, <strong>{user.firstName}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm px-3"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link className="btn btn-outline-primary btn-sm px-3" to="/login">
                    Sign In
                  </Link>
                  <Link className="btn btn-ss-primary btn-sm px-3" to="/register">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1">
        <Outlet />
      </main>

      <footer className="bg-white border-top py-4 mt-5">
        <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 small text-secondary">
          <div>
            <strong className="text-ss-primary">Suraksha Shield</strong> — Insurance Policy Selection Optimizer
          </div>
          <div>
            Demo premiums shown are indicative samples only and do not guarantee underwriting acceptance or issuance.
          </div>
        </div>
      </footer>
    </div>
  );
}
