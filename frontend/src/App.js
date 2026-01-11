import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { Toaster } from "./components/ui/sonner";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AuthCallback from "./pages/AuthCallback";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import YogaRoutineCreator from "./pages/YogaRoutineCreator";
import BreathingRoutineCreator from "./pages/BreathingRoutineCreator";
import RoutinePlayer from "./pages/RoutinePlayer";
import ProfilePage from "./pages/ProfilePage";
import StudentsPage from "./pages/StudentsPage";
import AssignmentsPage from "./pages/AssignmentsPage";

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const [authState, setAuthState] = useState({ checking: true, user: null });
  const location = useLocation();

  useEffect(() => {
    // If user data was passed from AuthCallback, use it
    if (location.state?.user) {
      setAuthState({ checking: false, user: location.state.user });
      return;
    }

    const checkAuth = async () => {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('Not authenticated');
        const user = await response.json();
        setAuthState({ checking: false, user });
      } catch (error) {
        setAuthState({ checking: false, user: null });
      }
    };
    checkAuth();
  }, [location.state]);

  if (authState.checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary font-serif text-2xl">Loading...</div>
      </div>
    );
  }

  if (!authState.user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(authState.user.role)) {
    // Redirect to appropriate dashboard
    const dashboardRoutes = {
      teacher: '/teacher',
      student: '/student',
      admin: '/admin'
    };
    return <Navigate to={dashboardRoutes[authState.user.role] || '/'} replace />;
  }

  return children;
};

// App Router with session_id detection
function AppRouter() {
  const location = useLocation();

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  // Check URL fragment for session_id synchronously during render
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      
      {/* Teacher Routes */}
      <Route path="/teacher" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <TeacherDashboard />
        </ProtectedRoute>
      } />
      <Route path="/teacher/yoga/new" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <YogaRoutineCreator />
        </ProtectedRoute>
      } />
      <Route path="/teacher/yoga/:routineId" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <YogaRoutineCreator />
        </ProtectedRoute>
      } />
      <Route path="/teacher/breathing/new" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <BreathingRoutineCreator />
        </ProtectedRoute>
      } />
      <Route path="/teacher/breathing/:routineId" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <BreathingRoutineCreator />
        </ProtectedRoute>
      } />
      <Route path="/teacher/students" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <StudentsPage />
        </ProtectedRoute>
      } />
      <Route path="/teacher/assignments" element={
        <ProtectedRoute allowedRoles={['teacher']}>
          <AssignmentsPage />
        </ProtectedRoute>
      } />
      
      {/* Student Routes */}
      <Route path="/student" element={
        <ProtectedRoute allowedRoles={['student']}>
          <StudentDashboard />
        </ProtectedRoute>
      } />
      <Route path="/student/assignments" element={
        <ProtectedRoute allowedRoles={['student']}>
          <AssignmentsPage />
        </ProtectedRoute>
      } />
      
      {/* Shared Routes */}
      <Route path="/routine/:type/:routineId" element={
        <ProtectedRoute allowedRoles={['teacher', 'student']}>
          <RoutinePlayer />
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute allowedRoles={['teacher', 'student', 'admin']}>
          <ProfilePage />
        </ProtectedRoute>
      } />
      
      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App min-h-screen bg-background">
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
