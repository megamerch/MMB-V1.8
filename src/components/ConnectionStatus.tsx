import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { AlertCircle, CheckCircle, Wifi, WifiOff } from 'lucide-react';

const ConnectionStatus: React.FC = () => {
  const [status, setStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      setStatus('checking');
      setError('');
      
      // Check if environment variables are set
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseAnonKey || 
          supabaseUrl === 'your_supabase_url' || 
          supabaseAnonKey === 'your_supabase_anon_key') {
        setStatus('error');
        setError('Supabase environment variables not configured. Please click "Connect to Supabase" in the top right.');
        return;
      }

      console.log('Testing Supabase connection...');
      
      // Test database connection
      const { error: dbError } = await supabase
        .from('profiles')
        .select('count', { count: 'exact', head: true });

      if (dbError) {
        console.error('Database connection error:', dbError);
        setStatus('error');
        setError(`Database connection failed: ${dbError.message}`);
        return;
      }

      console.log('Supabase connection successful');
      setStatus('connected');
    } catch (err: any) {
      console.error('Connection check error:', err);
      setStatus('error');
      setError(`Connection error: ${err.message}`);
    }
  };

  if (status === 'checking') {
    return (
      <div className="flex items-center space-x-2 text-yellow-600">
        <Wifi className="h-4 w-4 animate-pulse" />
        <span className="text-sm">Checking connection...</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center space-x-2 text-red-600 mb-2">
          <WifiOff className="h-5 w-5" />
          <span className="font-medium">Connection Error</span>
        </div>
        <p className="text-sm text-red-700">{error}</p>
        <button
          onClick={checkConnection}
          className="mt-2 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-green-600">
      <CheckCircle className="h-4 w-4" />
      <span className="text-sm">Connected to Supabase</span>
    </div>
  );
};

export default ConnectionStatus;