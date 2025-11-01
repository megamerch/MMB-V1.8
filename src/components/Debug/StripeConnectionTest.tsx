import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react';

const StripeConnectionTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [envCheck, setEnvCheck] = useState<any>(null);

  // Check environment variables on component mount
  useEffect(() => {
    const checkEnvVars = () => {
      const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      console.log('🔍 [ENV CHECK] Environment Variables:', {
        VITE_STRIPE_PUBLISHABLE_KEY: stripeKey ? `${stripeKey.substring(0, 12)}...` : 'NOT SET',
        VITE_SUPABASE_URL: supabaseUrl ? 'SET' : 'NOT SET',
        VITE_SUPABASE_ANON_KEY: supabaseAnonKey ? 'SET' : 'NOT SET',
        NODE_ENV: import.meta.env.MODE,
        DEV: import.meta.env.DEV,
        PROD: import.meta.env.PROD
      });
      
      setEnvCheck({
        stripe: {
          key: stripeKey,
          isSet: !!stripeKey && stripeKey !== 'your_stripe_publishable_key' && stripeKey !== 'undefined',
          keyType: stripeKey?.startsWith('pk_test_') ? 'Test' :
                   stripeKey?.startsWith('pk_live_') ? 'Live' : 'Invalid/Unknown',
          length: stripeKey?.length || 0
        },
        supabase: {
          urlSet: !!supabaseUrl && supabaseUrl !== 'your_supabase_url' && supabaseUrl !== 'undefined',
          keySet: !!supabaseAnonKey && supabaseAnonKey !== 'your_supabase_anon_key' && supabaseAnonKey !== 'undefined'
        },
        environment: import.meta.env.MODE
      });
    };
    
    checkEnvVars();
  }, []);

  const testStripeConnection = async () => {
    setTesting(true);
    setError('');
    setResults(null);

    try {
      // Get environment variables
      const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      
      if (!publishableKey) {
        throw new Error('VITE_STRIPE_PUBLISHABLE_KEY not found in environment variables');
      }

      // Validate that we're using a publishable key, not a secret key
      if (!publishableKey.startsWith('pk_')) {
        throw new Error('Invalid Stripe key format. Publishable keys should start with "pk_". Current key starts with: ' + publishableKey.substring(0, 3) + '...');
      }

      // Test if we can load Stripe
      const stripe = await import('@stripe/stripe-js').then(module => 
        module.loadStripe(publishableKey)
      );

      if (!stripe) {
        throw new Error('Failed to initialize Stripe with the provided key');
      }

      // Try to make a test API call to see what we can access
      // Note: We can't directly call Stripe API from frontend, but we can test the key format
      const keyInfo = {
        key: publishableKey,
        keyType: publishableKey.startsWith('pk_test_') ? 'Test Mode' : 
                 publishableKey.startsWith('pk_live_') ? 'Live Mode' : 'Unknown',
        keyFormat: publishableKey.startsWith('pk_') ? 'Valid Format' : 'Invalid Format',
        keyLength: publishableKey.length
      };

      // Test Supabase edge function connection
      let edgeFunctionTest = null;
      try {
        const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-checkout`, {
          method: 'OPTIONS',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        edgeFunctionTest = {
          status: response.status,
          accessible: response.status === 204 || response.status === 200,
          error: response.status >= 400 ? `HTTP ${response.status}` : null
        };
      } catch (err: any) {
        edgeFunctionTest = {
          status: 'Error',
          accessible: false,
          error: err.message
        };
      }

      setResults({
        stripeKey: keyInfo,
        edgeFunction: edgeFunctionTest,
        environment: {
          supabaseUrl: import.meta.env.VITE_SUPABASE_URL ? 'Set' : 'Missing',
          supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Set' : 'Missing',
        }
      });

    } catch (err: any) {
      setError(err.message);
    } finally {
      setTesting(false);
    }
  };

  const maskKey = (key: string) => {
    if (!key) return 'Not set';
    if (key.length < 10) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Stripe Connection Diagnostics</h2>
        <button
          onClick={testStripeConnection}
          disabled={testing}
          className="flex items-center space-x-2 px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 disabled:opacity-50 transition-colors"
        >
          {testing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle className="h-4 w-4" />
          )}
          <span>{testing ? 'Testing...' : 'Run Diagnostics'}</span>
        </button>
      </div>

      {/* Environment Variables Check */}
      {envCheck && (
        <div className="mb-6 bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Current Environment Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stripe Key Status</label>
              <div className={`text-sm font-medium ${
                envCheck.stripe.isSet ? 'text-green-600' : 'text-red-600'
              }`}>
                {envCheck.stripe.isSet ? '✅ Configured' : '❌ Not Configured'}
              </div>
              {envCheck.stripe.isSet && (
                <div className="text-xs text-gray-600 mt-1">
                  Type: {envCheck.stripe.keyType} | Length: {envCheck.stripe.length}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supabase Status</label>
              <div className={`text-sm font-medium ${
                envCheck.supabase.urlSet && envCheck.supabase.keySet ? 'text-green-600' : 'text-red-600'
              }`}>
                {envCheck.supabase.urlSet && envCheck.supabase.keySet ? '✅ Configured' : '❌ Not Configured'}
              </div>
              <div className="text-xs text-gray-600 mt-1">
                URL: {envCheck.supabase.urlSet ? 'Set' : 'Missing'} | 
                Key: {envCheck.supabase.keySet ? 'Set' : 'Missing'}
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2 text-red-600">
            <AlertCircle className="h-5 w-5" />
            <span className="font-medium">Connection Error</span>
          </div>
          <p className="mt-2 text-red-700">{error}</p>
        </div>
      )}

      {results && (
        <div className="space-y-6">
          {/* Stripe Key Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Stripe Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Publishable Key
                  <button
                    onClick={() => setShowKeys(!showKeys)}
                    className="ml-2 text-gray-400 hover:text-gray-600"
                  >
                    {showKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </label>
                <p className="text-sm font-mono bg-white p-2 rounded border">
                  {showKeys ? results.stripeKey.key : maskKey(results.stripeKey.key)}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Type</label>
                <p className={`text-sm font-medium ${
                  results.stripeKey.keyType === 'Test Mode' ? 'text-yellow-600' :
                  results.stripeKey.keyType === 'Live Mode' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.stripeKey.keyType}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Format</label>
                <p className={`text-sm font-medium ${
                  results.stripeKey.keyFormat === 'Valid Format' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.stripeKey.keyFormat}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Length</label>
                <p className="text-sm text-gray-600">{results.stripeKey.keyLength} characters</p>
              </div>
            </div>
          </div>

          {/* Edge Function Test */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Stripe Edge Function</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <p className={`text-sm font-medium ${
                  results.edgeFunction.accessible ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.edgeFunction.accessible ? 'Accessible' : 'Not Accessible'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Response</label>
                <p className="text-sm text-gray-600">
                  {results.edgeFunction.error || `HTTP ${results.edgeFunction.status}`}
                </p>
              </div>
            </div>
          </div>

          {/* Environment Variables */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Environment Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Supabase URL</label>
                <p className={`text-sm font-medium ${
                  results.environment.supabaseUrl === 'Set' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.environment.supabaseUrl}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Supabase Key</label>
                <p className={`text-sm font-medium ${
                  results.environment.supabaseKey === 'Set' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.environment.supabaseKey}
                </p>
              </div>
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Recommendations</h3>
            <div className="space-y-2 text-sm text-gray-800">
              {results.stripeKey.keyType === 'Test Mode' && (
                <p>• You're in Test Mode - make sure your products are created in Test Mode in Stripe Dashboard</p>
              )}
              {results.stripeKey.keyType === 'Live Mode' && (
                <p>• You're in Live Mode - make sure your products are created in Live Mode in Stripe Dashboard</p>
              )}
              {!results.edgeFunction.accessible && (
                <p>• Edge function not accessible - check Supabase deployment and environment variables</p>
              )}
              {results.stripeKey.keyFormat !== 'Valid Format' && (
                <p>• Invalid Stripe key format - check your VITE_STRIPE_PUBLISHABLE_KEY</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StripeConnectionTest;