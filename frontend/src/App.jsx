import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { CustomerLayout } from './components/layout/CustomerLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { HomePage } from './pages/customer/HomePage';
import { PolicyListPage } from './pages/customer/PolicyListPage';
import { PolicyDetailsPage } from './pages/customer/PolicyDetailsPage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { ProfilePage } from './pages/customer/ProfilePage';
import { RequirementFormPage } from './pages/customer/RequirementFormPage';
import { RecommendationsPage } from './pages/customer/RecommendationsPage';
import { ComparePage } from './pages/customer/ComparePage';
import { FavoritesPage } from './pages/customer/FavoritesPage';
import { HistoryPage } from './pages/customer/HistoryPage';
import { NotificationsPage } from './pages/customer/NotificationsPage';
import { DocumentsPage } from './pages/customer/DocumentsPage';
import { AssistantPage } from './pages/customer/AssistantPage';
import { EnquiriesPage } from './pages/customer/EnquiriesPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';
import { AdminPolicyFormPage } from './pages/admin/AdminPolicyFormPage';
import { AdminProvidersPage } from './pages/admin/AdminProvidersPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <CompareProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/policies" element={<PolicyListPage />} />
              <Route path="/policies/:id" element={<PolicyDetailsPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route path="/dashboard" element={<ProtectedRoute><CustomerDashboardPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/optimizer" element={<ProtectedRoute><RequirementFormPage /></ProtectedRoute>} />
              <Route path="/recommendations/:id" element={<ProtectedRoute><RecommendationsPage /></ProtectedRoute>} />
              <Route path="/compare" element={<ProtectedRoute><ComparePage /></ProtectedRoute>} />
              <Route path="/favorites" element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/assistant" element={<ProtectedRoute><AssistantPage /></ProtectedRoute>} />
              <Route path="/enquiries" element={<ProtectedRoute><EnquiriesPage /></ProtectedRoute>} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="policies" element={<AdminPoliciesPage />} />
              <Route path="policies/new" element={<AdminPolicyFormPage />} />
              <Route path="policies/:id/edit" element={<AdminPolicyFormPage />} />
              <Route path="providers" element={<AdminProvidersPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CompareProvider>
    </AuthProvider>
  );
}
