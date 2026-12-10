const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  const doctorId = 'f0faf704-861e-4c18-bc14-6c91a290f742';
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
      receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url)
    `)
    .or(`sender_id.eq.${doctorId},receiver_id.eq.${doctorId}`)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Messages count:', data.length);
    console.log('Messages:', JSON.stringify(data, null, 2));
  }
}

run();
