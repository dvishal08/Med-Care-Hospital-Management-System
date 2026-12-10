require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const http = require('http');

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function test() {
  // Login as Family member
  const { data: session } = await sb.auth.signInWithPassword({ email: 'dad@gmail.com', password: 'Password123!' });
  const token = session?.session?.access_token;
  
  if (!token) {
    console.log('❌ Could not get token');
    return;
  }
  console.log('✅ Got token for dad@gmail.com');

  // Test GET /api/messages
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/messages',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  };

  const req = http.request(options, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      const data = JSON.parse(body);
      console.log('GET /api/messages response status:', res.statusCode);
      console.log('Messages count:', data.messages?.length);
      if (data.messages?.length > 0) {
        console.log('First msg order check:', data.messages[0]?.created_at, '→', data.messages[data.messages.length-1]?.created_at);
        console.log('Message sample:', JSON.stringify(data.messages[0], null, 2));
      } else {
        console.log('No messages found. Full response:', JSON.stringify(data));
      }
    });
  });
  req.on('error', e => console.error('Request error:', e));
  req.end();

  // Test family members endpoint
  const options2 = { ...options, path: '/api/family/members' };
  const req2 = http.request(options2, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      const data = JSON.parse(body);
      console.log('\nGET /api/family/members status:', res.statusCode);
      console.log('Members:', JSON.stringify(data.members, null, 2));
    });
  });
  req2.on('error', e => console.error('Request2 error:', e));
  req2.end();
}

test().catch(console.error);
