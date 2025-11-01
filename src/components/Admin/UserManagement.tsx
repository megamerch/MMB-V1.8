import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Building, Mail, Phone, CheckCircle, XCircle, Loader2, Search, RefreshCw, Key } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Footer from '../Footer';

interface Profile {
  id: string;
  company_name: string;
  customer_name: string;
  email: string;
  phone: string | null;
  is_admin: boolean;
  created_at: string;
}

const UserManagement: React.FC = () => {
  const { profile: currentUserProfile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [resettingPasswordForUser, setResettingPasswordForUser] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const toggleAdminStatus = async (userId: string, currentStatus: boolean) => {
    if (!currentUserProfile?.is_admin) {
      setError('You do not have permission to perform this action.');
      return;
    }
    if (userId === currentUserProfile?.id && currentStatus === true) {
      setError('You cannot revoke your own admin status.');
      return;
    }

    if (!window.confirm(`Are you sure you want to ${currentStatus ? 'revoke admin status from' : 'grant admin status to'} this user?`)) {
      return;
    }

    setUpdatingUserId(userId);
    setError('');
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_admin: !currentStatus, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (error) throw error;

      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.id === userId ? { ...user, is_admin: !currentStatus } : user
        )
      );
    } catch (err: any) {
      setError(err.message || 'Failed to update admin status');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const sendPasswordResetEmail = async (userEmail: string, userId: string) => {
    if (!currentUserProfile?.is_admin) {
      setError('You do not have permission to perform this action.');
      return;
    }
    if (!window.confirm(`Are you sure you want to send a password reset email to ${userEmail}?`)) {
      return;
    }

    setResettingPasswordForUser(userId);
    setError('');
    try {
      // This sends a password reset email to the user.
      // The user will click a link in the email to set a new password.
      const { error } = await supabase.auth.resetPasswordForEmail(userEmail, {
        redirectTo: `${window.location.origin}/reset-password`, // Ensure this matches your reset password page
      });

      if (error) throw error;
      alert(`Password reset email sent to ${userEmail}`);
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email');
    } finally {
      setResettingPasswordForUser(null);
    }
  };

  const filteredUsers = users.filter(user =>
    user.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <div className="space-y-8">
        {loading && (
          <div className="bg-white shadow-lg rounded-lg p-12">
            <div className="flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading users...</p>
              </div>
            </div>
          </div>
        )}

        {!loading && (
          <>
        {/* Header */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="px-8 py-6 text-white" style={{ background: 'linear-gradient(to right, #000000, #000000)' }}>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">User Management</h1>
                <p className="text-gray-100 mt-1">Manage user accounts and permissions</p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{filteredUsers.length}</div>
                <div className="text-blue-100 text-sm">
                  {filteredUsers.length === 1 ? 'User' : 'Users'} Found
                </div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="px-8 py-6 bg-gray-50 border-b">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 w-full sm:w-64"
                />
              </div>
              <button
                onClick={fetchUsers}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Refresh Users</span>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-6 py-4 rounded-lg">
            {error}
          </div>
        )}

        {/* Users List */}
        {filteredUsers.length === 0 ? (
          <div className="bg-white shadow-lg rounded-lg p-12">
            <div className="text-center">
              <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Users Found</h3>
              <p className="text-gray-600">No users match your current search criteria.</p>
            </div>
          </div>
        ) : (
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Admin Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{user.customer_name}</div>
                            <div className="text-sm text-gray-500">{user.email}</div>
                            {user.phone && <div className="text-xs text-gray-500 flex items-center"><Phone className="h-3 w-3 mr-1" />{user.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 flex items-center">
                          <Building className="h-4 w-4 mr-2" />{user.company_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.is_admin ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {user.is_admin ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => toggleAdminStatus(user.id, user.is_admin)}
                            disabled={updatingUserId === user.id || user.id === currentUserProfile?.id}
                            className={`inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white ${
                              user.is_admin ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                            } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {updatingUserId === user.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : user.is_admin ? (
                              <XCircle className="h-4 w-4" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                            <span className="ml-1">{user.is_admin ? 'Revoke Admin' : 'Grant Admin'}</span>
                          </button>
                          <button
                            onClick={() => sendPasswordResetEmail(user.email, user.id)}
                            disabled={resettingPasswordForUser === user.id}
                            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {resettingPasswordForUser === user.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Key className="h-4 w-4" />
                            )}
                            <span className="ml-1">Reset Password</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
          </>
        )}
      </div>
      <Footer />
    </>
  );
};

export default UserManagement;