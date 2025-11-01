import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Loader2, Mail, Send, Eye, EyeOff, Server, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const EmailSMTPTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testingSupabaseLogs, setTestingSupabaseLogs] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState('');
  const [showRawError, setShowRawError] = useState(false);
  const [rawErrorData, setRawErrorData] = useState<any>(null);

  const testPasswordReset = async () => {
    if (!testEmail) {
      setError('Please enter an email address to test');
      return;
    }

    setTesting(true);
    setError('');
    setResults(null);
    setRawErrorData(null);

    try {
      console.log('🔄 [EMAIL TEST] Starting password reset test for:', testEmail);
      console.log('🔍 [EMAIL TEST] Environment check:', {
        supabaseUrl: import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Not set',
        mode: import.meta.env.MODE,
        timestamp: new Date().toISOString()
      });

      const startTime = Date.now();
      
      // Add more detailed logging for SMTP debugging
      console.log('📧 [EMAIL TEST] Attempting password reset with custom SMTP...');
      console.log('📧 [EMAIL TEST] Redirect URL:', `${window.location.origin}/reset-password`);
      
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(testEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
        captchaToken: undefined,
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      if (resetError) {
        console.error('❌ [EMAIL TEST] Password reset error:', resetError);
        console.error('❌ [EMAIL TEST] Error details:', {
          message: resetError.message,
          status: resetError.status,
          statusText: resetError.statusText,
          name: resetError.name,
          stack: resetError.stack
        });

        // Store raw error data for detailed analysis
        setRawErrorData({
          error: resetError,
          duration,
          timestamp: new Date().toISOString(),
          testEmail,
          environment: import.meta.env.MODE
        });

        // Analyze the error type
        let errorType = 'Unknown';
        let errorDescription = resetError.message || 'No error message provided';
        let troubleshootingSteps: string[] = [];

        if (resetError.message && resetError.message.includes('upstream request timeout')) {
          errorType = 'SMTP Server Timeout';
          errorDescription = 'Supabase cannot connect to your SMTP server within the timeout period';
          troubleshootingSteps = [
            'Verify SMTP server hostname is correct',
            'Check if port 465 is accessible (try port 587 instead)',
            'Confirm SMTP server is running and accepting connections',
            'Check firewall settings on your hosting provider',
            'Verify DNS resolution for mail.trade.megamerchbranding.co.uk'
          ];
        } else if (resetError.status === 504) {
          errorType = 'Gateway Timeout';
          errorDescription = 'The request timed out while trying to reach the SMTP server';
          troubleshootingSteps = [
            'SMTP server may be down or unreachable',
            'Try using port 587 with STARTTLS instead of port 465 with SSL',
            'Contact your hosting provider to verify SMTP service status',
            'Check if your hosting provider blocks outbound SMTP connections'
          ];
        } else if (resetError.message && resetError.message.includes('AuthRetryableFetchError')) {
          errorType = 'SMTP Configuration Error';
          errorDescription = 'Authentication or connection configuration issue';
          troubleshootingSteps = [
            'Verify SMTP username (usually your full email address)',
            'Check SMTP password is correct',
            'Ensure the email account exists and is active',
            'Try different encryption method (SSL vs STARTTLS)',
            'Verify SMTP server allows connections from external services',
            'Check if your hosting provider requires authentication',
            'Try port 587 instead of 465, or vice versa'
          ];
        } else if (resetError.message && resetError.message.includes('Invalid login')) {
          errorType = 'SMTP Authentication Failed';
          errorDescription = 'Username or password is incorrect';
          troubleshootingSteps = [
            'Double-check your email address as username',
            'Verify your email account password',
            'Check if two-factor authentication is enabled on email account',
            'Try creating an app-specific password if using 2FA'
          ];
        } else if (resetError.message && resetError.message.includes('Connection refused')) {
          errorType = 'SMTP Server Unreachable';
          errorDescription = 'Cannot connect to the SMTP server';
          troubleshootingSteps = [
            'Verify SMTP hostname is correct',
            'Check if the SMTP server is running',
            'Try different ports (25, 465, 587, 2525)',
            'Contact your hosting provider about SMTP availability'
          ];
        } else if (resetError.status === 429) {
          errorType = 'Rate Limit';
          errorDescription = 'Too many requests - rate limited';
          troubleshootingSteps = [
            'Wait a few minutes before trying again',
            'Check if you have exceeded email sending limits',
            'Consider upgrading your Supabase plan for higher limits'
          ];
        } else if (resetError.status === 400) {
          errorType = 'Bad Request';
          errorDescription = 'Invalid email address or configuration';
          troubleshootingSteps = [
            'Verify the email address format is correct',
            'Check if the email address exists in your user database',
            'Verify SMTP configuration in Supabase settings'
          ];
        } else if (resetError.status >= 500) {
          errorType = 'Server Error';
          errorDescription = 'Internal server error on Supabase side';
          troubleshootingSteps = [
            'Try again in a few minutes',
            'Check Supabase status page for outages',
            'Contact Supabase support if the issue persists'
          ];
        }

        setResults({
          success: false,
          errorType,
          errorDescription,
          troubleshootingSteps,
          duration,
          statusCode: resetError.status,
          errorMessage: resetError.message
        });

        throw resetError;
      }

      console.log('✅ [EMAIL TEST] Password reset email sent successfully');
      setResults({
        success: true,
        duration,
        message: `Password reset email sent successfully to ${testEmail}`,
        timestamp: new Date().toISOString()
      });

    } catch (err: any) {
      console.error('❌ [EMAIL TEST] Test failed:', err);
      
      let userFriendlyError = 'Email test failed';
      
      if (err.message && err.message.includes('upstream request timeout')) {
        userFriendlyError = 'SMTP server connection timeout. Your SMTP server is not responding.';
      } else if (err.status === 504) {
        userFriendlyError = 'Gateway timeout - SMTP server is unreachable.';
      } else if (err.message && err.message.includes('AuthRetryableFetchError')) {
        userFriendlyError = 'SMTP authentication or configuration error.';
      } else if (err.message) {
        userFriendlyError = err.message;
      }
      
      setError(userFriendlyError);
    } finally {
      setTesting(false);
    }
  };

  const testSMTPConnection = async () => {
    setTesting(true);
    setError('');
    setResults(null);

    try {
      console.log('🔍 [SMTP TEST] Testing SMTP configuration...');
      
      // Test basic Supabase auth service availability
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        throw new Error(`Auth service error: ${sessionError.message}`);
      }

      setResults({
        success: true,
        message: 'Supabase auth service is accessible',
        authServiceStatus: 'Available',
        hasSession: !!session,
        timestamp: new Date().toISOString()
      });

    } catch (err: any) {
      setError(`SMTP connection test failed: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  const checkSupabaseLogs = async () => {
    setTestingSupabaseLogs(true);
    try {
      // This is a placeholder - in reality, you'd need to check Supabase dashboard
      // But we can provide instructions
      setResults({
        success: true,
        message: 'Check Supabase Dashboard for detailed logs',
        logInstructions: [
          '1. Go to your Supabase Dashboard',
          '2. Navigate to Logs → Auth',
          '3. Look for recent password reset attempts',
          '4. Check for SMTP-related error messages',
          '5. Look for successful email send confirmations'
        ],
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      setError('Unable to check logs automatically. Please check Supabase Dashboard manually.');
    } finally {
      setTestingSupabaseLogs(false);
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center">
          <Mail className="h-6 w-6 mr-2" />
          Email SMTP Diagnostics
        </h2>
      </div>

      {/* Test Email Input */}
      <div className="mb-6">
        <label htmlFor="testEmail" className="block text-sm font-medium text-gray-700 mb-2">
          Test Email Address
        </label>
        <div className="flex space-x-3">
          <input
            id="testEmail"
            type="email"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Enter email to test password reset"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={testPasswordReset}
            disabled={testing || !testEmail}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>{testing ? 'Testing...' : 'Test Password Reset'}</span>
          </button>
        </div>
        <p className="text-sm text-gray-500 mt-1">
          This will attempt to send a password reset email to test your SMTP configuration
        </p>
      </div>

      {/* Additional Test Button */}
      <div className="mb-6">
        <button
          onClick={testSMTPConnection}
          disabled={testing}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          {testing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Server className="h-4 w-4" />
          )}
          <span>{testing ? 'Testing...' : 'Test Auth Service'}</span>
        </button>
      </div>
      
      {/* Check Supabase Logs Button */}
      <div className="mb-6">
        <button
          onClick={checkSupabaseLogs}
          disabled={testingSupabaseLogs}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 transition-colors"
        >
          {testingSupabaseLogs ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
          <span>{testingSupabaseLogs ? 'Checking...' : 'Check Supabase Logs'}</span>
        </button>
        <p className="text-sm text-gray-500 mt-1">
          Get instructions for checking detailed SMTP logs in Supabase Dashboard
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2 text-red-600 mb-2">
            <AlertCircle className="h-5 w-5" />
            <span className="font-medium">Email Test Failed</span>
          </div>
          <p className="text-red-700 mb-3">{error}</p>
          
          {rawErrorData && (
            <div className="mt-3">
              <button
                onClick={() => setShowRawError(!showRawError)}
                className="flex items-center space-x-2 text-sm text-red-600 hover:text-red-800"
              >
                {showRawError ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showRawError ? 'Hide' : 'Show'} Raw Error Data</span>
              </button>
              
              {showRawError && (
                <div className="mt-3 p-3 bg-red-100 border border-red-300 rounded text-xs">
                  <pre className="whitespace-pre-wrap overflow-x-auto">
                    {JSON.stringify(rawErrorData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Results Display */}
      {results && (
        <div className="space-y-6">
          {results.success ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 text-green-600 mb-2">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Test Successful</span>
              </div>
              <p className="text-green-700">{results.message}</p>
              {results.duration && (
                <p className="text-sm text-green-600 mt-2">
                  <Clock className="h-4 w-4 inline mr-1" />
                  Response time: {results.duration}ms
                </p>
              )}
            </div>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 text-red-600 mb-3">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">Error Type: {results.errorType}</span>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-red-900 mb-2">Description:</h4>
                  <p className="text-red-700">{results.errorDescription}</p>
                </div>
                
                {results.statusCode && (
                  <div>
                    <h4 className="font-medium text-red-900 mb-2">Technical Details:</h4>
                    <div className="text-sm text-red-700 space-y-1">
                      <p>Status Code: {results.statusCode}</p>
                      <p>Duration: {results.duration}ms</p>
                      {results.errorMessage && <p>Error Message: {results.errorMessage}</p>}
                    </div>
                  </div>
                )}
                
                {results.troubleshootingSteps && results.troubleshootingSteps.length > 0 && (
                  <div>
                    <h4 className="font-medium text-red-900 mb-2">Troubleshooting Steps:</h4>
                    <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                      {results.troubleshootingSteps.map((step: string, index: number) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Log Instructions */}
          {results && results.logInstructions && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
              <div className="flex items-center space-x-2 text-blue-600 mb-3">
                <Eye className="h-5 w-5" />
                <span className="font-medium">How to Check Supabase Logs</span>
              </div>
              <ol className="list-decimal list-inside text-sm text-blue-700 space-y-1">
                {results.logInstructions.map((instruction: string, index: number) => (
                  <li key={index}>{instruction}</li>
                ))}
              </ol>
              <div className="mt-3 p-2 bg-blue-100 border border-blue-300 rounded text-xs text-blue-800">
                <strong>💡 What to look for:</strong> Error messages containing "SMTP", "timeout", "authentication failed", or "connection refused"
              </div>
            </div>
          )}
        </div>
      )}

      {/* SMTP Configuration Info */}
      <div className="mt-6 bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Current SMTP Configuration</h3>
        <div className="text-sm text-gray-700 space-y-2">
          <p><strong>Recommended Server:</strong> mail.megamerchbranding.co.uk</p>
          <p><strong>Alternative Server:</strong> smtp.megamerchbranding.co.uk</p>
          <p><strong>Recommended Ports:</strong></p>
          <ul className="list-disc list-inside ml-4 text-xs space-y-1">
            <li><strong>Port 587</strong> with STARTTLS (recommended)</li>
            <li><strong>Port 465</strong> with SSL/TLS</li>
            <li><strong>Port 25</strong> (often blocked by hosting providers)</li>
            <li><strong>Port 2525</strong> (alternative port, sometimes works)</li>
          </ul>
          <p><strong>Common Issues:</strong></p>
          <ul className="list-disc list-inside ml-4 space-y-1 text-xs">
            <li>SMTP server not responding (timeout errors)</li>
            <li>Incorrect port configuration (try both 465 and 587)</li>
            <li>Authentication failures (wrong username/password)</li>
            <li>Firewall blocking outbound SMTP connections</li>
            <li>DNS resolution issues for the mail server</li>
            <li>Email account requires app-specific password (if 2FA enabled)</li>
            <li>Hosting provider blocking outbound SMTP on certain ports</li>
          </ul>
        </div>
      </div>

      {/* Known Error Patterns */}
      <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h3 className="font-semibold text-yellow-900 mb-3">Known Error Patterns</h3>
        <div className="text-sm text-yellow-800 space-y-2">
          <div>
            <strong>AuthRetryableFetchError</strong>
            <p className="text-xs mt-1">Usually indicates SMTP server connection timeout or configuration error</p>
          </div>
          <div>
            <strong>Status 504 - Gateway Timeout</strong>
            <p className="text-xs mt-1">SMTP server is unreachable or not responding within timeout period</p>
          </div>
          <div>
            <strong>upstream request timeout</strong>
            <p className="text-xs mt-1">Supabase cannot establish connection to your SMTP server</p>
          </div>
          <div>
            <strong>Invalid login / Authentication failed</strong>
            <p className="text-xs mt-1">Wrong username/password or 2FA blocking access</p>
          </div>
          <div>
            <strong>Connection refused</strong>
            <p className="text-xs mt-1">SMTP server is not accepting connections on the specified port</p>
          </div>
        </div>
      </div>
      
      {/* Troubleshooting Checklist */}
      <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 className="font-semibold text-green-900 mb-3">SMTP Troubleshooting Checklist</h3>
        <div className="text-sm text-green-800 space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">✅ Configuration to Verify:</h4>
              <ul className="list-disc list-inside text-xs space-y-1">
                <li>SMTP hostname (try both mail.* and smtp.*)</li>
                <li>Port (try 587, then 465, then 2525)</li>
                <li>Encryption (try STARTTLS, then SSL)</li>
                <li>Username (full email address)</li>
                <li>Password (email account password)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">🔍 Things to Check:</h4>
              <ul className="list-disc list-inside text-xs space-y-1">
                <li>Email account exists and is active</li>
                <li>No 2FA blocking app access</li>
                <li>Hosting provider allows SMTP</li>
                <li>Firewall not blocking ports</li>
                <li>DNS resolves correctly</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailSMTPTest;