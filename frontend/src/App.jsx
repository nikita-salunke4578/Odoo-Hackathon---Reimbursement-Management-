import React, { useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import AdminSignup from './pages/AdminSignup';
import DashAdmin from './pages/DashAdmin';
import DashManager from './pages/DashManager';
import DashEmployee from './pages/DashEmployee';
import DashApprovalRules from './pages/DashApprovalRules';
import SidebarLayout from './components/SidebarLayout';
import Profile from './pages/Profile';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading App...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />;

  return <SidebarLayout>{children}</SidebarLayout>;
};

function App() {
  const { user } = useContext(AuthContext);

  return (
    <Routes>
      <Route path="/" element={
        user ? (
          user.role === 'admin' ? <Navigate to="/admin" /> :
            (user.role === 'manager' || user.role === 'finance' || user.role === 'director') ? <Navigate to="/manager" /> :
              <Navigate to="/employee" />
        ) : <Navigate to="/login" />
      } />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<AdminSignup />} />

      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><DashAdmin /></ProtectedRoute>} />
      <Route path="/admin/rules" element={<ProtectedRoute allowedRoles={['admin']}><DashApprovalRules /></ProtectedRoute>} />
      <Route path="/manager" element={<ProtectedRoute allowedRoles={['manager', 'finance', 'director', 'admin']}><DashManager /></ProtectedRoute>} />
      <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee', 'manager', 'admin', 'finance', 'director']}><DashEmployee /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    </Routes>
  );
}

export default App;
