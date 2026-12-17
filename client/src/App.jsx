import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';

// Student Pages
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentInternshipsPage from './pages/student/StudentInternshipsPage';
import StudentInternshipDetailPage from './pages/student/StudentInternshipDetailPage';
import StudentApplicationsPage from './pages/student/StudentApplicationsPage';
import StudentApplicationDetailPage from './pages/student/StudentApplicationDetailPage';
import StudentInterviewsPage from './pages/student/StudentInterviewsPage';
import StudentOffersPage from './pages/student/StudentOffersPage';
import StudentProgressPage from './pages/student/StudentProgressPage';
import StudentCompletionsPage from './pages/student/StudentCompletionsPage';
import StudentNotificationsPage from './pages/student/StudentNotificationsPage';
import SettingsPage from './pages/student/SettingsPage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminStudentsPage from './pages/admin/AdminStudentsPage';
import AdminInternshipsPage from './pages/admin/AdminInternshipsPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminInterviewsPage from './pages/admin/AdminInterviewsPage';
import AdminOffersPage from './pages/admin/AdminOffersPage';
import AdminCompletionsPage from './pages/admin/AdminCompletionsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3800,
              className:
                'text-sm font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-lg'
            }}
          />
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Student Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<DashboardLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboardPage />} />
                <Route path="profile" element={<StudentProfilePage />} />
                <Route path="internships" element={<StudentInternshipsPage />} />
                <Route path="internships/:id" element={<StudentInternshipDetailPage />} />
                <Route path="applications" element={<StudentApplicationsPage />} />
                <Route path="applications/:id" element={<StudentApplicationDetailPage />} />
                <Route path="interviews" element={<StudentInterviewsPage />} />
                <Route path="offers" element={<StudentOffersPage />} />
                <Route path="progress" element={<StudentProgressPage />} />
                <Route path="completions" element={<StudentCompletionsPage />} />
                <Route path="notifications" element={<StudentNotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Admin Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<DashboardLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="students" element={<AdminStudentsPage />} />
                <Route path="internships" element={<AdminInternshipsPage />} />
                <Route path="applications" element={<AdminApplicationsPage />} />
                <Route path="interviews" element={<AdminInterviewsPage />} />
                <Route path="offers" element={<AdminOffersPage />} />
                <Route path="completions" element={<AdminCompletionsPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="notifications" element={<AdminNotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
