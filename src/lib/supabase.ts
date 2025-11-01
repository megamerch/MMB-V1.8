import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Debug environment variables in production
console.log('Environment check:', {
  hasSupabaseUrl: !!supabaseUrl,
  hasSupabaseKey: !!supabaseAnonKey,
  nodeEnv: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD
});

if (!supabaseUrl || supabaseUrl === 'undefined' || supabaseUrl === 'your_supabase_url') {
  const error = `VITE_SUPABASE_URL is not defined. Current value: "${supabaseUrl}". Please set up your environment variables in Netlify.`;
  console.error(error);
  throw new Error(error);
}

if (!supabaseAnonKey || supabaseAnonKey === 'undefined' || supabaseAnonKey === 'your_supabase_anon_key') {
  const error = `VITE_SUPABASE_ANON_KEY is not defined. Current value: "${supabaseAnonKey}". Please set up your environment variables in Netlify.`;
  console.error(error);
  throw new Error(error);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);


export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          company_name: string;
          customer_name: string;
          email: string;
          phone: string | null;
          is_admin: boolean;
          total_meters_ordered: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          company_name: string;
          customer_name: string;
          email: string;
          phone?: string | null;
          is_admin?: boolean;
          total_meters_ordered?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          company_name?: string;
          customer_name?: string;
          email?: string;
          phone?: string | null;
          is_admin?: boolean;
          total_meters_ordered?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          order_number: string;
          company_name: string;
          customer_name: string;
          total_amount: number;
          vat_amount: number;
          shipping_amount: number;
          status: 'pending' | 'processing' | 'completed' | 'cancelled';
          payment_intent_id: string | null;
          tracking_number: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          order_number: string;
          company_name: string;
          customer_name: string;
          total_amount: number;
          vat_amount: number;
          shipping_amount: number;
          status?: 'pending' | 'processing' | 'completed' | 'cancelled';
          payment_intent_id?: string | null;
          tracking_number?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          order_number?: string;
          company_name?: string;
          customer_name?: string;
          total_amount?: number;
          vat_amount?: number;
          shipping_amount?: number;
          status?: 'pending' | 'processing' | 'completed' | 'cancelled';
          payment_intent_id?: string | null;
          tracking_number?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          artwork_file_name: string;
          artwork_file_url: string;
          number_of_sheets: number;
          price_per_sheet: number;
          total_price: number;
          created_at: string;
          printer_assigned: string | null;
          product_id: string | null;
          product_name: string | null;
          product_description: string | null;
          customer_notes: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          artwork_file_name: string;
          artwork_file_url: string;
          number_of_sheets: number;
          price_per_sheet: number;
          total_price: number;
          created_at?: string;
          printer_assigned?: string | null;
          product_id?: string | null;
          product_name?: string | null;
          product_description?: string | null;
          customer_notes?: string | null;
        };
        Update: {
          id?: string;
          order_id?: string;
          artwork_file_name?: string;
          artwork_file_url?: string;
          number_of_sheets?: number;
          price_per_sheet?: number;
          total_price?: number;
          created_at?: string;
          printer_assigned?: string | null;
          product_id?: string | null;
          product_name?: string | null;
          product_description?: string | null;
          customer_notes?: string | null;
        };
      };
    };
  };
};