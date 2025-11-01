import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, companyName: string, customerName: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  profile: any;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let authSubscription: { data: { subscription: { unsubscribe: () => void } } } | null = null;

    // Get initial session
    const getInitialSession = async () => {
      try {
        setError(null);
        console.log('🔍 Getting initial session...');
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Session error, clearing auth state:', error.message);
          // Clear auth state on session error (e.g., invalid refresh token)
          if (mounted) {
            setSession(null);
            setUser(null);
            setProfile(null);
          }
          return;
        }
        
        console.log('📋 Session data:', session ? 'Found' : 'Not found');
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          if (session?.user) {
            console.log('👤 User found, fetching profile...');
            await fetchProfile(session.user.id);
          } else {
            console.log('❌ No user in session');
          }
        }
      } catch (error) {
        console.error('Error getting initial session:', error);
        if (mounted) {
          // Clear auth state on any session error
          setSession(null);
          setUser(null);
          setProfile(null);
          setError('Failed to load session');
        }
      } finally {
        if (mounted) {
          console.log('✅ Initial session loading completed');
          setLoading(false);
        }
      }
    };

    const setupAuth = async () => {
      try {
        await getInitialSession();
        
        // Listen for auth changes
        authSubscription = supabase.auth.onAuthStateChange(
          async (event, session) => {
            if (!mounted) return;

            console.log('🔄 Auth state change event:', event);
            console.log('👤 Session user:', session?.user?.id || 'none');

            try {
              setError(null);
              setSession(session);
              setUser(session?.user ?? null);

              if (session?.user) {
                console.log('✅ User authenticated, fetching profile...');
                // Only fetch profile if we have a valid session and Supabase is configured
                if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
                  await fetchProfile(session.user.id);
                } else {
                  console.warn('Supabase not properly configured. Profile fetch skipped.');
                  setProfile(null);
                }
                console.log('✅ Auth state update complete');
              } else {
                console.log('❌ No user in session, clearing profile');
                setProfile(null);
              }
            } catch (error) {
              console.error('Error in auth state change:', error);
              if (mounted) {
                // Don't set error state for fetch failures, just log them
                console.warn('Non-critical auth error, continuing without profile data');
                setProfile(null);
              }
            }
          }
        );
      } catch (error) {
        console.error('Error setting up auth:', error);
        if (mounted) {
          setError('Failed to initialize authentication');
          setLoading(false);
        }
      }
    };

    setupAuth();

    return () => {
      mounted = false;
      if (authSubscription?.data?.subscription?.unsubscribe) {
        try {
          authSubscription.data.subscription.unsubscribe();
        } catch (error) {
          console.error('Error unsubscribing from auth changes:', error);
        }
      }
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    if (!userId) return;
    
    try {
      // Check if Supabase is properly configured before making requests
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseAnonKey || 
          supabaseUrl === 'your_supabase_url' || 
          supabaseAnonKey === 'your_supabase_anon_key') {
        console.warn('Supabase not configured, skipping profile fetch');
        setProfile(null);
        return;
      }

      console.log('Fetching user profile...');
      const { data, error } = await supabase
        .from('profiles')
        .select('*, total_meters_ordered')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('Profile fetch error:', error);
        throw error;
      }
      
      console.log('Profile fetched successfully:', data);
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Don't throw the error to prevent auth state change from failing
      // Just log it and continue without profile data
      setProfile(null);
    }
  };

  const signIn = async (email: string, password: string) => {
    setError(null);
    console.log('SignIn: Starting authentication for:', email);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('SignIn: Authentication failed:', error);
      throw error;
    }

    console.log('SignIn: Authentication successful, user:', data.user?.id);
    console.log('SignIn: Session:', data.session ? 'Created' : 'Not created');

    // Ensure the local state is updated immediately
    if (data.session && data.user) {
      console.log('SignIn: Updating auth context with session');
      setSession(data.session);
      setUser(data.user);
      // Fetch the user's profile
      await fetchProfile(data.user.id);
      console.log('SignIn: Auth context updated successfully');
    }
  };

  const signUp = async (email: string, password: string, companyName: string, customerName: string) => {
    setError(null);
    console.log('SignUp: Starting auth signup for:', email);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error('SignUp: Auth signup failed:', {
        message: error.message,
        status: error.status,
        code: error.code,
        details: error
      });
      throw error;
    }

    console.log('SignUp: Auth signup successful, user:', data.user?.id);
    console.log('SignUp: Session created:', data.session ? 'Yes' : 'No');

    if (data.user) {
      console.log('SignUp: Creating profile for user:', data.user.id);
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: data.user.id,
            company_name: companyName,
            customer_name: customerName,
            email: email,
            is_admin: false,
          },
        ]);

      if (profileError) {
        console.error('SignUp: Profile creation failed:', {
          message: profileError.message,
          code: profileError.code,
          details: profileError.details,
          hint: profileError.hint,
          fullError: profileError
        });
        throw profileError;
      }

      console.log('SignUp: Profile created successfully');

      // Update local state with the new user and session
      if (data.session) {
        console.log('SignUp: Updating auth context with session');
        setSession(data.session);
        setUser(data.user);
        // Fetch the profile we just created
        await fetchProfile(data.user.id);
        console.log('SignUp: Auth context updated successfully');
      } else {
        console.warn('SignUp: No session created, user needs to verify email');
      }
    } else {
      console.warn('SignUp: No user returned from auth.signUp');
    }
  };

  const signOut = async () => {
    try {
      setError(null);
      console.log('🚪 SignOut: Starting sign out process...');

      // Clear local state first for immediate UI update
      setSession(null);
      setUser(null);
      setProfile(null);
      console.log('✅ SignOut: Local auth state cleared');

      // Then call Supabase to clear the session on the server
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('❌ SignOut: Error from Supabase:', error);
        // Don't throw error since local state is already cleared
        // This ensures user is logged out locally even if server call fails
      } else {
        console.log('✅ SignOut: Successfully signed out from Supabase');
      }

      console.log('✅ SignOut: Sign out complete');
    } catch (error) {
      console.error('❌ SignOut: Failed to sign out:', error);
      // Don't throw - we want to ensure user is logged out locally
      // Local state is already cleared above
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  const value = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    profile,
    error,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};