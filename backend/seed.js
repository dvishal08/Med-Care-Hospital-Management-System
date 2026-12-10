require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

const MOCK_USERS = [
  // Doctors
  { email: 'sarah.jenkins@thani.com', password: 'Password123!', full_name: 'Dr. Sarah Jenkins', role: 'Doctor', specialty: 'Cardiologist', rating: 4.9, bg: '#7c3aed', initial: 'SJ', phone: '9876543210' },
  { email: 'michael.chen@thani.com', password: 'Password123!', full_name: 'Dr. Michael Chen', role: 'Doctor', specialty: 'Neurologist', rating: 4.8, bg: '#0d9488', initial: 'MC', phone: '9876543211' },
  { email: 'arjun.mehta@thani.com', password: 'Password123!', full_name: 'Dr. Arjun Mehta', role: 'Doctor', specialty: 'General Physician', rating: 4.7, bg: '#0ea5e9', initial: 'AM', phone: '9876543212' },
  { email: 'lisa.wong@thani.com', password: 'Password123!', full_name: 'Dr. Lisa Wong', role: 'Doctor', specialty: 'Dermatologist', rating: 4.9, bg: '#ec4899', initial: 'LW', phone: '9876543213' },
  // Nurses
  { email: 'clara.nurse@thani.com', password: 'Password123!', full_name: 'Clara Oswald', role: 'Nurse', phone: '9876543214' },
  { email: 'rory.nurse@thani.com', password: 'Password123!', full_name: 'Rory Williams', role: 'Nurse', phone: '9876543215' },
  // Drivers
  { email: 'jim.driver@thani.com', password: 'Password123!', full_name: 'Jim Hopper', role: 'Ambulance Driver', phone: '9876543216' },
  { email: 'brian.driver@thani.com', password: 'Password123!', full_name: 'Brian OConner', role: 'Ambulance Driver', phone: '9876543217' },
  // Patients
  { email: 'john.doe@gmail.com', password: 'Password123!', full_name: 'John Doe', role: 'Patient', phone: '9876543218' },
  { email: 'jane.smith@gmail.com', password: 'Password123!', full_name: 'Jane Smith', role: 'Patient', phone: '9876543219' },
  { email: 'robert.johnson@gmail.com', password: 'Password123!', full_name: 'Robert Johnson', role: 'Patient', phone: '9876543220' },
  { email: 'emily.davis@gmail.com', password: 'Password123!', full_name: 'Emily Davis', role: 'Patient', phone: '9876543221' },
  { email: 'david.wilson@gmail.com', password: 'Password123!', full_name: 'David Wilson', role: 'Patient', phone: '9876543222' },
];

async function seed() {
  console.log('🌱 Starting database seed...');
  
  const createdProfiles = { Doctor: [], Nurse: [], 'Ambulance Driver': [], Patient: [] };

  for (const u of MOCK_USERS) {
    console.log(`Creating user: ${u.email}`);
    // Check if user exists
    const { data: existingUser } = await supabase.from('profiles').select('*').eq('email', u.email).single();
    
    let userId;
    if (existingUser) {
      console.log(`User ${u.email} already exists, skipping auth creation.`);
      userId = existingUser.id;
      // Update phone if not set or modified
      await supabase.from('profiles').update({ phone: u.phone }).eq('id', userId);
      createdProfiles[u.role].push({ ...existingUser, phone: u.phone });
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { full_name: u.full_name, role: u.role }
      });
      if (error) {
        console.error(`Error creating ${u.email}:`, error.message);
        continue;
      }
      userId = data.user.id;
      
      // Wait for trigger to create profile
      await new Promise(res => setTimeout(res, 500));

      // Update phone in profiles table
      await supabase.from('profiles').update({ phone: u.phone }).eq('id', userId);
      
      const { data: newProfile } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (newProfile) {
        createdProfiles[u.role].push(newProfile);
      }
    }

    // If doctor, insert doctor specific details
    if (u.role === 'Doctor') {
      const { data: existingDoc } = await supabase.from('doctors').select('id').eq('id', userId).single();
      if (!existingDoc) {
        await supabase.from('doctors').insert({
          id: userId,
          specialty: u.specialty,
          rating: u.rating,
          available: true
        });
        console.log(`  Added doctor metadata for ${u.full_name}`);
      }
    }
  }

  console.log('✅ Users populated. Now generating realistic records...');

  const patients = createdProfiles['Patient'];
  const doctors = createdProfiles['Doctor'];
  const nurses = createdProfiles['Nurse'];
  const drivers = createdProfiles['Ambulance Driver'];

  if (patients.length === 0 || doctors.length === 0 || nurses.length === 0 || drivers.length === 0) {
    console.log('Missing some roles, aborting record generation.');
    return;
  }

  // 1. Appointments
  console.log('Generating Appointments...');
  for (let i = 0; i < 5; i++) {
    await supabase.from('appointments').insert({
      patient_id: patients[i % patients.length].id,
      doctor_id: doctors[i % doctors.length].id,
      scheduled_at: new Date(Date.now() + Math.random() * 86400000 * 7).toISOString(),
      type: i % 2 === 0 ? 'In-Person' : 'Online',
      status: 'upcoming'
    });
  }

  // 2. Nurse Tasks
  console.log('Generating Nurse Tasks...');
  for (let i = 0; i < 6; i++) {
    await supabase.from('nurse_tasks').insert({
      nurse_id: nurses[i % nurses.length].id,
      patient_id: patients[i % patients.length].id,
      task: ['Check blood pressure', 'Administer medication', 'Change IV fluid', 'Collect blood sample'][i % 4],
      ward: 'Wing B',
      priority: i === 0 ? 'High' : 'Normal',
      status: 'pending'
    });
  }

  // 3. Emergencies
  console.log('Generating Emergencies...');
  for (let i = 0; i < 2; i++) {
    await supabase.from('emergencies').insert({
      patient_id: patients[i % patients.length].id,
      driver_id: drivers[i % drivers.length].id,
      latitude: 13.0827 + (Math.random() * 0.05),
      longitude: 80.2707 + (Math.random() * 0.05),
      address: `123 Main St, Location ${i}`,
      type: 'Cardiac Arrest',
      status: i === 0 ? 'dispatched' : 'completed',
      priority: 'P1'
    });
  }

  console.log('🎉 Seeding Complete!');
}

seed().catch(console.error);
