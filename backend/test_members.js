const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function test() {
  const { data: members, error } = await supabase
    .from('family_links')
    .select(`
      *,
      patient:profiles!family_links_patient_id_fkey(
        id, full_name, email, avatar_url, blood_group, health_score, health_status
      )
    `)
    .eq('family_id', '3c842cc3-fa4a-415a-9134-2ed21a75ee05');

  console.log('MEMBERS:', JSON.stringify(members, null, 2));
  console.log('ERROR:', error);
}

test();
