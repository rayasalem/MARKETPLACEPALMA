
import { createClient } from '@supabase/supabase-js';

// Configuration for Palma Project
const supabaseUrl = 'https://wzfzijqhcjmjtxdatyjf.supabase.co';
const supabaseAnonKey = 'sb_publishable_HoJR-9UuvTE1pmV6lTQwww_FPRwGd0p';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;
