const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  const { data, error } = await supabase.from('medical_reports').insert({
    title: 'Test Report from Script',
    type: 'Lab Result',
    notes: 'Encrypted notes here (not really)',
    patient_id: '463fc5df-21ad-4ceb-a52e-f3c78b036bb3' // John Doe
  }).select();

  console.log('Data:', data);
  console.log('Error:', error);
}

run();
