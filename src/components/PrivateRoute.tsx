import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

interface PrivateRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, adminOnly = false }) => {
  const { user, loading, profile } = useAuth();

  console.log('PrivateRoute check:', {
    loading,
    hasUser: !!user,
    userId: user?.id,
    hasProfile: !!profile,
    isAdmin: profile?.is_admin,
    adminOnly
  });

  if (loading) {
    console.log('PrivateRoute: Still loading auth state');
    return <LoadingSpinner fullScreen />;
  }

  if (!user) {
    console.log('PrivateRoute: No user, redirecting to signin');
    return <Navigate to="/signin" replace />;
  }

  if (adminOnly && !profile?.is_admin) {
    console.log('PrivateRoute: Admin required but user is not admin');
    return <Navigate to="/orders" replace />;
  }

  console.log('PrivateRoute: Access granted');
  return <>{children}</>;
};

export default PrivateRoute;