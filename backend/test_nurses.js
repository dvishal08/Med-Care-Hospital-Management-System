require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const http = require('http');

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function test() {
  console.log('--- Logging in as doctor: shanmucheenu1@gmail.com ---');
  let { data, error } = await sb.auth.signInWithPassword({
    email: 'shanmucheenu1@gmail.com',
    password: 'Password123!'
  });

  if (error || !data?.session) {
    console.error('❌ Login failed:', error?.message);
    return;
  }

  const token = data.session.access_token;
  console.log('✅ Logged in successfully. Token:', token.substring(0, 20) + '...');

  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/doctor/nurses',
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  };

  const req = http.request(options, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      console.log('GET /api/doctor/nurses status:', res.statusCode);
      try {
        const responseData = JSON.parse(body);
        console.log('Nurses Count:', responseData.nurses?.length);
        console.log('Nurses sample:', JSON.stringify(responseData.nurses, null, 2));
      } catch (err) {
        console.error('Failed to parse response body:', body);
      }
    });
  });

  req.on('error', e => console.error('Request error:', e));
  req.end();
}

test().catch(console.error);
