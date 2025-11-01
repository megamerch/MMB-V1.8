import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Package, Settings, Users, ShoppingBag, Plus, User, Building, Hash } from 'lucide-react';
import { supabase } from '../lib/supabase';
import SubscriptionStatus from './Stripe/SubscriptionStatus';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, signOut, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [orderCount, setOrderCount] = useState<number>(0);

  useEffect(() => {
    const fetchOrderCount = async () => {
      if (!profile?.id) return;

      try {
        const { count, error } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', profile.id);

        if (error) {
          console.error('Error fetching order count:', error);
          return;
        }

        setOrderCount(count || 0);
      } catch (error) {
        console.error('Error fetching order count:', error);
      }
    };

    fetchOrderCount();
  }, [profile?.id]);

  const handleSignOut = async () => {
    try {
      console.log('🚪 Starting sign out process...');
      await signOut();
      console.log('✅ Sign out successful, redirecting to sign in...');
      // Use window.location for a hard redirect to ensure clean state
      window.location.href = '/signin';
    } catch (error) {
      console.error('❌ Error signing out:', error);
      // Even if there's an error, redirect to signin since local state is cleared
      window.location.href = '/signin';
    }
  };

  const navigation = [
    // Order-related navigation - only shown to regular users
    ...(profile?.is_admin ? [] : [
      { name: 'New Order', href: '/orders/new', icon: Plus },
      { name: 'Order History', href: '/orders', icon: Package },
      { name: 'Products', href: '/products', icon: ShoppingBag },
    ]),
    // Admin-only navigation
    ...(profile?.is_admin ? [
      { name: 'Admin Portal', href: '/admin', icon: Users },
      { name: 'User Management', href: '/admin/users', icon: Users },
      { name: 'Debug Tools', href: '/debug', icon: Settings }
    ] : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar Navigation */}
      {user && (
        <aside className="w-64 bg-black text-white flex flex-col">
          {/* Logo Section */}
          <div className="p-6 border-b border-gray-700">
            <Link to={profile?.is_admin ? "/admin" : "/orders"} className="flex flex-col items-center space-y-3">
              <img
                src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300"
                alt="Mega Merch Branding Logo"
                className="h-16 w-auto"
              />
              <div className="text-center">
                <div className="text-lg font-bold text-white">DTF Transfer Portal</div>
                <div className="text-xs text-gray-300">Professional Ordering System</div>
              </div>
            </Link>
          </div>

          {/* User Profile Section */}
          <div className="p-6 border-b border-gray-700">
            <div className="flex items-center space-x-3 mb-4">
              {profile?.company_logo_url ? (
                <img
                  src={profile.company_logo_url}
                  alt={`${profile.company_name} logo`}
                  className="w-10 h-10 object-contain rounded-lg bg-white p-1"
                />
              ) : (
                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-white" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate">{profile?.customer_name}</div>
                <div className="text-sm text-gray-300 truncate">{profile?.company_name}</div>
              </div>
            </div>

            {/* Subscription Status */}
            <div className="mb-4">
              <SubscriptionStatus />
            </div>

            {/* Metrics Section */}
            <div className="space-y-2">
              {/* Total Meters Ordered */}
              {!profile?.is_admin && (
                <div className="bg-gray-800 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Building className="h-4 w-4 text-green-400" />
                      <span className="text-sm text-gray-300">Total Ordered</span>
                    </div>
                    <div className="text-lg font-bold text-green-400">
                      {(profile?.total_meters_ordered || 0).toFixed(1)}m
                    </div>
                  </div>
                </div>
              )}

              {/* Order Count */}
              {!profile?.is_admin && (
                <div className="bg-gray-800 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Hash className="h-4 w-4 text-green-400" />
                      <span className="text-sm text-gray-300">Order Count</span>
                    </div>
                    <div className="text-lg font-bold text-green-400">
                      {orderCount}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Navigation */}
          <nav className="flex-1 px-4 py-6">
            <div className="space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === item.href
                      ? profile?.is_admin
                        ? 'bg-gray-800 text-white border border-gray-600'
                        : 'bg-green-600 text-white'
                      : profile?.is_admin
                        ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                        : 'text-gray-300 hover:text-white hover:bg-green-600'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              ))}

              {/* Settings Link */}
              <Link
                to="/settings"
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === '/settings'
                    ? profile?.is_admin
                      ? 'bg-gray-800 text-white border border-gray-600'
                      : 'bg-green-600 text-white'
                    : profile?.is_admin
                      ? 'text-gray-300 hover:text-white hover:bg-gray-800'
                      : 'text-gray-300 hover:text-white hover:bg-green-600'
                }`}
              >
                <Settings className="h-5 w-5" />
                <span>Settings</span>
              </Link>

              {/* Sign Out Button */}
              <button
                onClick={handleSignOut}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  profile?.is_admin
                    ? 'text-gray-300 hover:text-white hover:bg-red-600'
                    : 'text-gray-300 hover:text-white hover:bg-red-600'
                }`}
              >
                <LogOut className="h-5 w-5" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Version Number */}
            <div className="px-4 py-3 border-t border-gray-700">
              <div className="text-xs text-gray-500 text-center">
                mmb-v1.7
              </div>
            </div>
          </nav>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Header (minimal for authenticated users, full for public) */}
        {!user && (
          <nav className="shadow-sm border-b border-gray-700" style={{ backgroundColor: '#000000' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-center items-center py-4">
                <Link to="/" className="flex flex-col items-center space-y-1">
                  <img 
                    src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300" 
                    alt="Mega Merch Branding Logo" 
                    className="h-16 w-auto"
                  />
                  <span className="text-lg font-bold text-white">DTF Transfer Portal</span>
                </Link>
              </div>
            </div>
          </nav>
        )}

        {/* Main Content */}
        <main className="flex-1 p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;