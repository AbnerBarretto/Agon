import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');
    const { data, error } = await supabase.auth.getSession();
    console.log('Session response:', { hasSession: !!data?.session, error: error?.message || null });

    const { data: testData, error: qError } = await supabase.from('profiles').select('*').limit(1);
    console.log('Query response:', { count: testData?.length ?? 0, error: qError?.message || null });
  } catch (err) {
    console.error('Connection error:', err);
  }
}

testConnection();
