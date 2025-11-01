import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Loader2, Eye, EyeOff, Database, Key } from 'lucide-react';

const SupabaseConnectionTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [envCheck, setEnvCheck] = useState<any>(null);

  // Check environment variables on component mount
  useEffect(() => {
    const checkEnvVars = () => {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      console.log('🔍 [SUPABASE ENV CHECK] Environment Variables:', {
        VITE_SUPABASE_URL: supabaseUrl || 'NOT SET',
        VITE_SUPABASE_ANON_KEY: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'NOT SET',
        NODE_ENV: import.meta.env.MODE,
        DEV: import.meta.env.DEV,
        PROD: import.meta.env.PROD
      });
      
      setEnvCheck({
        supabase: {
          url: supabaseUrl,
          urlSet: !!supabaseUrl && supabaseUrl !== 'your_supabase_url' && supabaseUrl !== 'undefined',
          urlValid: supabaseUrl?.includes('supabase.co') || false,
          anonKey: supabaseAnonKey,
          keySet: !!supabaseAnonKey && supabaseAnonKey !== 'your_supabase_anon_key' && supabaseAnonKey !== 'undefined',
          keyValid: supabaseAnonKey?.startsWith('eyJ') || false,
          keyLength: supabaseAnonKey?.length || 0
        },
        environment: import.meta.env.MODE
      });
    };
    
    checkEnvVars();
  }, []);

  const testSupabaseConnection = async () => {
    setTesting(true);
    setError('');
    setResults(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!supabaseUrl || supabaseUrl === 'your_supabase_url') {
        throw new Error('VITE_SUPABASE_URL is not configured properly');
      }

      if (!supabaseAnonKey || supabaseAnonKey === 'your_supabase_anon_key') {
        throw new Error('VITE_SUPABASE_ANON_KEY is not configured properly');
      }

      // Test basic connection
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(supabaseUrl, supabaseAnonKey);

      // Test auth endpoint
      let authTest = null;
      try {
        const { data, error } = await supabase.auth.getSession();
        authTest = {
          accessible: !error,
          error: error?.message || null,
          hasSession: !!data.session
        };
      } catch (err: any) {
        authTest = {
          accessible: false,
          error: err.message,
          hasSession: false
        };
      }

      // Test database connection
      let dbTest = null;
      try {
        const { error } = await supabase
          .from('profiles')
          .select('count', { count: 'exact', head: true });
        
        dbTest = {
          accessible: !error,
          error: error?.message || null
        };
      } catch (err: any) {
        dbTest = {
          accessible: false,
          error: err.message
        };
      }

      setResults({
        supabaseConfig: {
          url: supabaseUrl,
          urlValid: supabaseUrl.includes('supabase.co'),
          keyLength: supabaseAnonKey.length,
          keyFormat: supabaseAnonKey.startsWith('eyJ') ? 'Valid JWT format' : 'Invalid format'
        },
        authTest,
        dbTest
      });

    } catch (err: any) {
      setError(err.message);
    } finally {
      setTesting(false);
    }
  };

  const maskKey = (key: string) => {
    if (!key) return 'Not set';
    if (key.length < 20) return key;
    return key.substring(0, 20) + '...' + key.substring(key.length - 8);
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 flex items-center">
          <Database className="h-6 w-6 mr-2" />
          Supabase Connection Diagnostics
        </h2>
        <button
          onClick={testSupabaseConnection}
          disabled={testing}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          {testing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle className="h-4 w-4" />
          )}
          <span>{testing ? 'Testing...' : 'Test Connection'}</span>
        </button>
      </div>

      {/* Current Environment Variables */}
      {envCheck && (
        <div className="mb-6 bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
            <Key className="h-5 w-5 mr-2" />
            Current Environment Configuration
          </h3>
          
          <div className="space-y-4">
            {/* Supabase URL */}
            <div className="border border-gray-200 rounded-lg p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">VITE_SUPABASE_URL</label>
                <div className={`text-sm font-medium ${
                  envCheck.supabase.urlSet && envCheck.supabase.urlValid ? 'text-green-600' : 'text-red-600'
                }`}>
                  {envCheck.supabase.urlSet && envCheck.supabase.urlValid ? '✅ Valid' : '❌ Invalid'}
                </div>
              </div>
              <div className="text-sm font-mono bg-gray-100 p-2 rounded">
                {showKeys ? envCheck.supabase.url : maskKey(envCheck.supabase.url)}
              </div>
              {envCheck.supabase.url && !envCheck.supabase.urlValid && (
                <div className="mt-2 text-xs text-red-600">
                  URL should contain 'supabase.co' (e.g., https://your-project.supabase.co)
                </div>
              )}
            </div>

            {/* Supabase Anon Key */}
            <div className="border border-gray-200 rounded-lg p-3 bg-white">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">VITE_SUPABASE_ANON_KEY</label>
                <div className={`text-sm font-medium ${
                  envCheck.supabase.keySet && envCheck.supabase.keyValid ? 'text-green-600' : 'text-red-600'
                }`}>
                  {envCheck.supabase.keySet && envCheck.supabase.keyValid ? '✅ Valid' : '❌ Invalid'}
                </div>
              </div>
              <div className="text-sm font-mono bg-gray-100 p-2 rounded">
                {showKeys ? envCheck.supabase.anonKey : maskKey(envCheck.supabase.anonKey)}
              </div>
              <div className="mt-1 text-xs text-gray-600">
                Length: {envCheck.supabase.keyLength} characters
                {envCheck.supabase.keyValid ? ' | JWT format ✅' : ' | Invalid format ❌'}
              </div>
            </div>

            {/* Show/Hide Keys Toggle */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowKeys(!showKeys)}
                className="flex items-center space-x-2 px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 transition-colors"
              >
                {showKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{showKeys ? 'Hide Keys' : 'Show Keys'}</span>
              </button>
            </div>
          </div>

          {/* Configuration Issues */}
          {(!envCheck.supabase.urlSet || !envCheck.supabase.keySet || !envCheck.supabase.urlValid || !envCheck.supabase.keyValid) && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="text-red-800 text-sm font-medium mb-2">Configuration Issues Found:</div>
              <ul className="text-red-700 text-sm space-y-1">
                {!envCheck.supabase.urlSet && (
                  <li>• VITE_SUPABASE_URL is not set or is using placeholder value</li>
                )}
                {envCheck.supabase.urlSet && !envCheck.supabase.urlValid && (
                  <li>• VITE_SUPABASE_URL format is invalid (should contain 'supabase.co')</li>
                )}
                {!envCheck.supabase.keySet && (
                  <li>• VITE_SUPABASE_ANON_KEY is not set or is using placeholder value</li>
                )}
                {envCheck.supabase.keySet && !envCheck.supabase.keyValid && (
                  <li>• VITE_SUPABASE_ANON_KEY format is invalid (should be a JWT token starting with 'eyJ')</li>
                )}
              </ul>
              <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
                <strong>💡 How to fix:</strong> Get your credentials from Supabase Dashboard → Settings → API
              </div>
            </div>
          )}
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
          {/* Supabase Configuration Results */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Connection Test Results</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL Validation</label>
                <p className={`text-sm font-medium ${
                  results.supabaseConfig.urlValid ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.supabaseConfig.urlValid ? 'Valid Supabase URL' : 'Invalid URL Format'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Key Format</label>
                <p className={`text-sm font-medium ${
                  results.supabaseConfig.keyFormat === 'Valid JWT format' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.supabaseConfig.keyFormat}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Auth Service</label>
                <p className={`text-sm font-medium ${
                  results.authTest.accessible ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.authTest.accessible ? 'Accessible' : 'Not Accessible'}
                </p>
                {results.authTest.error && (
                  <p className="text-xs text-red-600 mt-1">{results.authTest.error}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Database</label>
                <p className={`text-sm font-medium ${
                  results.dbTest.accessible ? 'text-green-600' : 'text-red-600'
                }`}>
                  {results.dbTest.accessible ? 'Accessible' : 'Not Accessible'}
                </p>
                {results.dbTest.error && (
                  <p className="text-xs text-red-600 mt-1">{results.dbTest.error}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupabaseConnectionTest;