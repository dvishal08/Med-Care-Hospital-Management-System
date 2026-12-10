require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const http = require('http');

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

function apiGet(path, token) {
  return new Promise((resolve) => {
    const req = http.request({ hostname: 'localhost', port: 5000, path, method: 'GET', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } }, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(body) }));
    });
    req.end();
  });
}

function apiPost(path, token, payload) {
  const body = JSON.stringify(payload);
  return new Promise((resolve) => {
    const req = http.request({ hostname: 'localhost', port: 5000, path, method: 'POST', headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
      let b = '';
      res.on('data', c => b += c);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(b) }));
    });
    req.write(body);
    req.end();
  });
}

async function test() {
  // Login as Patient (angath)
  const { data: patSession } = await sb.auth.signInWithPassword({ email: 'dharaneesh10.9.2008@gmail.com', password: 'Password123!' });
  const patToken = patSession?.session?.access_token;
  console.log('Patient login:', patToken ? '✅' : '❌');

  // Login as Family (dad)
  const { data: famSession } = await sb.auth.signInWithPassword({ email: 'dad@gmail.com', password: 'Password123!' });
  const famToken = famSession?.session?.access_token;
  console.log('Family login:', famToken ? '✅' : '❌');

  if (!patToken || !famToken) return;

  // Test patient's family members
  const famMembers = await apiGet('/api/patient/family-members', patToken);
  console.log('\nPatient → GET /api/patient/family-members status:', famMembers.status);
  console.log('Family member for patient:', JSON.stringify(famMembers.data?.members?.[0]?.family, null, 2));

  // Test patient GET messages
  const patMsgs = await apiGet('/api/messages', patToken);
  console.log('\nPatient → GET /api/messages status:', patMsgs.status, 'count:', patMsgs.data?.messages?.length);

  // Test Family sends message to Patient
  const familyId = '3c842cc3-fa4a-415a-9134-2ed21a75ee05';
  const patientId = 'b79e95a9-cec1-4384-bdc1-836043e18882';

  console.log('\n--- Sending message: Family → Patient ---');
  const sendResp = await apiPost('/api/messages', famToken, { receiver_id: patientId, content: 'Test from family!' });
  console.log('POST /api/messages status:', sendResp.status);
  console.log('Response:', JSON.stringify(sendResp.data));

  // Verify patient can see the message
  const patMsgs2 = await apiGet('/api/messages', patToken);
  console.log('\nPatient messages after family send:', patMsgs2.data?.messages?.length, 'total');
  const newMsg = patMsgs2.data?.messages?.find(m => m.content === 'Test from family!');
  console.log('New message visible to patient?', newMsg ? '✅ YES' : '❌ NO');
}

test().catch(console.error);
