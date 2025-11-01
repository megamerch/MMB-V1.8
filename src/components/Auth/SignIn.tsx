import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Package, Eye, EyeOff, Mail, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import ConnectionStatus from '../ConnectionStatus';

const SignIn: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const { signIn } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      console.log('SignIn form: Starting sign in process');
      await signIn(email, password);
      console.log('SignIn form: Sign in successful, waiting for state update');

      // Small delay to ensure auth state is fully updated
      await new Promise(resolve => setTimeout(resolve, 100));

      console.log('SignIn form: Navigating to new order page');
      navigate('/orders/new', { replace: true });
    } catch (err: any) {
      console.error('SignIn form: Error during sign in', err);
      setError(err.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setResetError('');

    try {
      console.log('🔄 Starting password reset for email:', resetEmail);
      console.log('🔍 Current environment:', {
        supabaseUrl: import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Not set',
        mode: import.meta.env.MODE
      });

      // Add additional debugging for email reset
      console.log('📧 Reset email details:', {
        email: resetEmail,
        redirectTo: `${window.location.origin}/reset-password`,
        timestamp: new Date().toISOString()
      });

      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
        // Add additional options that might help with delivery
        captchaToken: undefined, // Explicitly set to avoid captcha issues
      });

      if (error) {
        console.error('❌ Password reset error:', error);
        console.error('Error details:', {
          message: error.message,
          status: error.status,
          statusText: error.statusText,
          name: error.name
        });
        throw error;
      }

      console.log('✅ Password reset email sent successfully');
      setResetSuccess(true);
    } catch (err: any) {
      console.error('❌ Password reset failed:', err);
      
      // Extract detailed error information
      let errorMessage = 'Failed to send reset email';
      let isTimeoutError = false;
      let isConfigError = false;
      
      // Check for timeout errors
      if (err.message && err.message.includes('upstream request timeout')) {
        isTimeoutError = true;
        errorMessage = 'SMTP server connection timeout. Please check your SMTP configuration in Supabase.';
      } else if (err.status === 504) {
        isTimeoutError = true;
        errorMessage = 'Gateway timeout - SMTP server is not responding. Please verify your SMTP settings.';
      } else if (err.message && err.message.includes('AuthRetryableFetchError')) {
        isConfigError = true;
        errorMessage = 'SMTP configuration error. Please check your server hostname, port, and credentials.';
      } else if (err.message) {
        errorMessage = err.message;
      } else if (err.status === 429) {
        errorMessage = 'Too many requests. Please wait a few minutes before trying again.';
      } else if (err.status === 400) {
        errorMessage = 'Invalid email address or email not found.';
      } else if (err.status >= 500) {
        errorMessage = 'Server error. Please try again later or contact support.';
      } else if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (!err.message && typeof err === 'object') {
        errorMessage = 'Unknown error occurred. Please check your SMTP configuration in Supabase.';
      }
      
      setResetError(errorMessage);
      
      // Log additional troubleshooting info for timeout errors
      if (isTimeoutError || isConfigError) {
        console.log('🔧 SMTP Troubleshooting Info:');
        console.log('- Check if mail.trade.megamerchbranding.co.uk is accessible');
        console.log('- Verify port 465 is open and accepting connections');
        console.log('- Confirm SMTP username and password are correct');
        console.log('- Try using port 587 with STARTTLS instead of port 465 with SSL');
        console.log('- Check if your hosting provider blocks outbound SMTP connections');
      }
    } finally {
      setResetLoading(false);
    }
  };

  const closeForgotPasswordModal = () => {
    setShowForgotPassword(false);
    setResetEmail('');
    setResetError('');
    setResetSuccess(false);
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <img 
            src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300" 
            alt="Mega Merch Branding Logo" 
            className="mx-auto h-24 w-auto mb-4 drop-shadow-lg"
          />
          <h2 className="mt-6 text-3xl font-bold text-gray-900">Ordering Portal</h2>
          <p className="mt-2 text-sm text-gray-600">Sign in to your account</p>
        </div>

        <div className="bg-white py-8 px-6 shadow-lg rounded-lg">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm pr-10"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm text-blue-600 hover:text-blue-500 font-medium"
              >
                Forgot your password?
              </button>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </div>

            <div className="text-center">
              <span className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link to="/signup" className="font-medium text-gray-900 hover:text-gray-700">
                  Sign up
                </Link>
              </span>
            </div>
          </form>
        </div>
      </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden shadow-xl">
            {/* Header */}
            <div className="px-6 py-4 bg-green-600 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Mail className="h-6 w-6" />
                  <div>
                    <h3 className="text-lg font-semibold">Reset Password</h3>
                    <p className="text-green-100 text-sm">We'll send you a reset link</p>
                  </div>
                </div>
                <button
                  onClick={closeForgotPasswordModal}
                  className="p-2 text-green-100 hover:text-white hover:bg-green-700 rounded transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="px-6 py-6">
              {resetSuccess ? (
                <div className="text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mail className="h-8 w-8 text-green-600" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">Check Your Email</h4>
                  <p className="text-gray-600 mb-4">
                    We've sent a password reset link to <strong>{resetEmail}</strong>
                  </p>
                  <p className="text-sm text-gray-500 mb-6">
                    Click the link in the email to reset your password. The link will expire in 1 hour.
                  </p>
                  <button
                    onClick={closeForgotPasswordModal}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <p className="text-gray-600 mb-4">
                      Enter your email address and we'll send you a link to reset your password.
                    </p>
                  </div>

                  {resetError && (
                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                      <div className="font-medium mb-2">Email Reset Failed</div>
                      <div className="mb-3">{resetError}</div>
                      {resetError.includes('timeout') || resetError.includes('configuration') ? (
                        <div className="text-xs bg-red-100 p-2 rounded border border-red-300">
                          <div className="font-medium mb-1">Common Solutions:</div>
                          <ul className="list-disc list-inside space-y-1">
                            <li>Verify SMTP server hostname: mail.trade.megamerchbranding.co.uk</li>
                            <li>Check if port 465 is accessible (try port 587 instead)</li>
                            <li>Confirm SMTP username and password are correct</li>
                            <li>Contact your hosting provider about SMTP connectivity</li>
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  )}

                  <div>
                    <label htmlFor="resetEmail" className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <input
                      id="resetEmail"
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter your email address"
                    />
                  </div>

                  <div className="flex space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={closeForgotPasswordModal}
                      disabled={resetLoading}
                      className="flex-1 px-4 py-2 bg-green-200 text-green-800 rounded-lg hover:bg-green-300 disabled:opacity-50 transition-colors font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={resetLoading || !resetEmail}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      {resetLoading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SignIn;