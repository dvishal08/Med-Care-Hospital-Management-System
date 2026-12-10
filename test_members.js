const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'backend', '.env') });

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function test() {
  const { data: members, error } = await supabase
    .from('family_links')
    .select(`
      *,
      family:profiles!family_links_family_id_fkey(id, full_name, email, avatar_url)
    `)
    .eq('patient_id', 'b79e95a9-cec1-4384-bdc1-836043e18882')
    .eq('status', 'active');

  console.log('MEMBERS:', JSON.stringify(members, null, 2));
  console.log('ERROR:', error);
}

test();
