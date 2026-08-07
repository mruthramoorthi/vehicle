import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getToken, removeToken, authService } from './services/api';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import VerifyOTP from './components/auth/VerifyOTP';
import CustomerDashboard from './components/dashboard/CustomerDashboard';
import OwnerDashboard from './components/dashboard/OwnerDashboard';
import SellerDashboard from './components/dashboard/SellerDashboard';
import LabourDashboard from './components/dashboard/LabourDashboard';
import ProtectedRoute from './utils/roleGuard';
import VehicleForm from './components/vehicles/VehicleForm';
import VehicleDetail from './components/vehicles/VehicleDetail';
import VehicleViewers from './components/vehicles/VehicleViewers';
import './index.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const token = getToken();
      if (token) {
        try {
          // Rehydrate the real user (including role) from the server -
          // without this, a reload always fell back to the customer view.
          const result = await authService.getProfile();
          if (result.success) {
            setCurrentUser(result.data);
            setIsAuthenticated(true);
          } else {
            removeToken();
          }
        } catch (err) {
          // Token invalid/expired
          removeToken();
        }
      }
      setLoading(false);
    };
    loadSession();
  }, []);

  const handleLogin = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    removeToken();
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={
          !isAuthenticated ? <Login onLogin={handleLogin} /> : <Navigate to="/" />
        } />
        <Route path="/register" element={
          !isAuthenticated ? <Register /> : <Navigate to="/" />
        } />
        <Route path="/verify-otp" element={
          !isAuthenticated ? <VerifyOTP /> : <Navigate to="/" />
        } />

        <Route path="/" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            {currentUser?.role === 'owner' && (
              <OwnerDashboard user={currentUser} onLogout={handleLogout} />
            )}
            {currentUser?.role === 'seller' && (
              <SellerDashboard user={currentUser} onLogout={handleLogout} />
            )}
            {currentUser?.role === 'labour' && (
              <LabourDashboard user={currentUser} onLogout={handleLogout} />
            )}
            {(!currentUser || currentUser?.role === 'customer') && (
              <CustomerDashboard user={currentUser} onLogout={handleLogout} />
            )}
          </ProtectedRoute>
        } />

        <Route path="/add-vehicle" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <VehicleForm user={currentUser} />
          </ProtectedRoute>
        } />

        <Route path="/edit-vehicle/:id" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <VehicleForm user={currentUser} />
          </ProtectedRoute>
        } />

        <Route path="/vehicle/:id" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <VehicleDetail />
          </ProtectedRoute>
        } />

        <Route path="/vehicle/:id/viewers" element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <VehicleViewers />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;