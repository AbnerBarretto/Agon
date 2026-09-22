import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ksvgtzzjvshsuwgzvgkm.supabase.co';
const supabaseAnonKey = 'sb_publishable_j6jM8onp_Jwg2Gr9RKwEMQ_Wd_Kflqq';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testConnection() {
  try {
    console.log('Testing Supabase connection...');
    const { data, error } = await supabase.auth.getSession();
    console.log('Session response:', { hasSession: !!data?.session, error: error?.message || null });
    
    // Try to query
    const { data: testData, error: qError } = await supabase.from('profiles').select('*').limit(1);
    console.log('Query response:', { data: testData, error: qError?.message || null });
  } catch (err) {
    console.error('Connection error:', err);
  }
}

testConnection();
