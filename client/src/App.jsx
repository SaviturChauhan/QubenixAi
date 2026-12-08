import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { DashboardSkeleton } from "./components/ui/Skeleton";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const InternsPage = lazy(() => import("./pages/admin/InternsPage"));
const TasksPage = lazy(() => import("./pages/admin/TasksPage"));
const SubmissionsPage = lazy(() => import("./pages/admin/SubmissionsPage"));
const InternDashboard = lazy(() => import("./pages/intern/InternDashboard"));
const InternSubmissionsPage = lazy(() => import("./pages/intern/InternSubmissionsPage"));
const InternProfilePage = lazy(() => import("./pages/intern/InternProfilePage"));

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === "admin" ? "/admin/dashboard" : "/intern/dashboard"}
      replace
    />
  );
}

function PageFallback() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        <DashboardSkeleton />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Admin Protected Routes */}
              <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/interns" element={<InternsPage />} />
                <Route path="/admin/tasks" element={<TasksPage />} />
                <Route path="/admin/submissions" element={<SubmissionsPage />} />
              </Route>

              {/* Intern Protected Routes */}
              <Route element={<ProtectedRoute allowedRoles={["intern"]} />}>
                <Route path="/intern/dashboard" element={<InternDashboard />} />
                <Route path="/intern/submissions" element={<InternSubmissionsPage />} />
                <Route path="/intern/profile" element={<InternProfilePage />} />
              </Route>

              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </Suspense>
        </BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: {
              borderRadius: "8px",
              background: "#18181B",
              color: "#FAFAFA",
              fontSize: "12px",
              border: "1px solid #27272A",
            },
          }}
        />
      </AuthProvider>
    </ErrorBoundary>
  );
}
