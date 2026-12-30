import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="container py-5">
      <section className="ss-hero p-4 p-md-5 mb-5 shadow-sm">
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <span className="badge bg-light text-dark mb-3 px-3 py-2 rounded-pill fw-semibold">
              Backtracking-Powered Policy Selection Platform
            </span>
            <h1 className="display-5 fw-bold mb-3">
              Discover, Compare & Select Insurance With Full Transparency
            </h1>
            <p className="fs-5 text-white-50 mb-4" style={{ maxWidth: '640px' }}>
              Compare Health, Life, and Car insurance plans against your exact budget, coverage,
              eligibility, and preferences — with clear explanations for every recommendation and rejection.
            </p>
            <div className="d-flex flex-wrap gap-3">
              <Link to="/policies" className="btn btn-light btn-lg fw-semibold px-4 text-ss-primary">
                Browse Active Policies
              </Link>
              <Link to="/register" className="btn btn-outline-light btn-lg px-4">
                Create Free Account
              </Link>
            </div>
          </div>
          <div className="col-lg-4">
            <div className="bg-white text-dark rounded-4 p-4 shadow">
              <h5 className="fw-bold mb-3 text-ss-primary">Supported Categories</h5>
              <div className="d-flex flex-column gap-3">
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold">Health Insurance</div>
                  <div className="small text-secondary">Individual & family floater plans</div>
                </div>
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold">Life Insurance</div>
                  <div className="small text-secondary">Income protection & term plans</div>
                </div>
                <div className="p-3 bg-light rounded-3 border">
                  <div className="fw-bold">Car Insurance</div>
                  <div className="small text-secondary">Comprehensive & third-party cover</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold text-ss-primary mb-2">Backtracking Engine</h5>
            <p className="text-secondary mb-0">
              Separates candidate pre-filtering, recursive backtracking constraint checks, and multi-factor ranking with zero hidden heuristics.
            </p>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold text-ss-primary mb-2">Explainable Results</h5>
            <p className="text-secondary mb-0">
              See exactly why a plan qualifies or fails budget, coverage, age eligibility, category, or validity requirements.
            </p>
          </div>
        </div>
        <div className="col-md-4">
          <div className="ss-card p-4 h-100">
            <h5 className="fw-bold text-ss-primary mb-2">Verified Governance</h5>
            <p className="text-secondary mb-0">
              Role-based admin controls, immutable audit logs, policy versioning, and transparent indicative pricing labels.
            </p>
          </div>
        </div>
      </section>

      <div className="ss-disclaimer">
        <strong>Disclaimer:</strong> Sample policies and premiums in this demonstration environment are indicative only, do not represent real-time insurer quotations, and do not guarantee underwriting acceptance or policy issuance.
      </div>
    </div>
  );
}
