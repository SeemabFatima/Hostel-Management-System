// Browser-side Supabase client (publishable key only).
//
// In HRMMS all data goes through the Express API: tables have Row Level
// Security enabled with no public policies, so this client cannot read them.
// It is here for browser-safe Supabase features you may add later (Storage
// for photos, Realtime, etc.). NEVER put the secret key in frontend code.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = url && key
  ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
