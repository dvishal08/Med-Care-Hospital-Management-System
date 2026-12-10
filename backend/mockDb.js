// ═══════════════════════════════════════════════════════
// MEDCARE HOSPITAL - COMPLETE REALISTIC MOCK DATABASE
// ═══════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');

const BUNDLED_DB_FILE = path.join(__dirname, 'mock_db_data.json');
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DB_FILE = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'medcare_mock_db_data.json')
  : BUNDLED_DB_FILE;

// Helper for date offsets relative to today
function offsetDate(daysOffset, hours = 10, minutes = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// Initial seed data generator
function createInitialMockData() {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Dynamic maternity dates (~28 weeks gestation)
  const lmpDate = new Date(now.getTime() - 28 * 7 * 86400000).toISOString().split('T')[0];
  const eddDate = new Date(now.getTime() + 12 * 7 * 86400000).toISOString().split('T')[0];
  const roomDate = new Date(now.getTime() + 11 * 7 * 86400000).toISOString().split('T')[0];
  const lmpDate2 = new Date(now.getTime() - 22 * 7 * 86400000).toISOString().split('T')[0];
  const eddDate2 = new Date(now.getTime() + 18 * 7 * 86400000).toISOString().split('T')[0];

  // 1. PROFILES (27 users across all 6 roles)
  const profiles = [
    // ── PATIENTS (8) ──
    {
      id: 'mock-patient-id',
      email: 'patient@medcare.com',
      full_name: 'Alex Patient',
      role: 'Patient',
      phone: '+91 98765 43210',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      date_of_birth: '1996-05-14',
      gender: 'Female',
      address: '42 Serenity Boulevard, Green Glen, Chennai, Tamil Nadu',
      health_score: 92,
      health_status: 'Excellent',
      last_health_assessment: now.toISOString(),
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-patient-2',
      email: 'john.doe@gmail.com',
      full_name: 'John Doe',
      role: 'Patient',
      phone: '+91 98765 43218',
      avatar_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      date_of_birth: '1981-06-25',
      gender: 'Male',
      address: '88 Lakeview Enclave, Adyar, Chennai',
      health_score: 84,
      health_status: 'Good',
      last_health_assessment: yesterday.toISOString(),
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-patient-3',
      email: 'priya.sharma@gmail.com',
      full_name: 'Priya Sharma',
      role: 'Patient',
      phone: '+91 98765 43219',
      avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      date_of_birth: '1997-09-11',
      gender: 'Female',
      address: '15 Ocean Breeze Apts, Besant Nagar, Chennai',
      health_score: 95,
      health_status: 'Excellent',
      last_health_assessment: yesterday.toISOString(),
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-patient-4',
      email: 'ravi.kumar@gmail.com',
      full_name: 'Ravi Kumar',
      role: 'Patient',
      phone: '+91 98765 43231',
      avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256',
      blood_group: 'AB+',
      date_of_birth: '1974-02-19',
      gender: 'Male',
      address: '214 Anna Nagar West, Chennai',
      health_score: 76,
      health_status: 'Good',
      last_health_assessment: yesterday.toISOString(),
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-patient-5',
      email: 'ananya.iyer@gmail.com',
      full_name: 'Ananya Iyer',
      role: 'Patient',
      phone: '+91 98765 43232',
      avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O-',
      date_of_birth: '1993-11-08',
      gender: 'Female',
      address: '9 Lotus Court, Mylapore, Chennai',
      health_score: 89,
      health_status: 'Good',
      last_health_assessment: now.toISOString(),
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-patient-6',
      email: 'karthik.nair@gmail.com',
      full_name: 'Karthik Nair',
      role: 'Patient',
      phone: '+91 98765 43233',
      avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B-',
      date_of_birth: '1986-04-03',
      gender: 'Male',
      address: '54 Palm Residency, Velachery, Chennai',
      health_score: 71,
      health_status: 'Recovering',
      last_health_assessment: yesterday.toISOString(),
      created_at: lastWeek.toISOString()
    },
    {
      id: 'mock-patient-7',
      email: 'meera.patel@gmail.com',
      full_name: 'Meera Patel',
      role: 'Patient',
      phone: '+91 98765 43234',
      avatar_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A-',
      date_of_birth: '2001-08-22',
      gender: 'Female',
      address: '301 Emerald Towers, T. Nagar, Chennai',
      health_score: 91,
      health_status: 'Excellent',
      last_health_assessment: now.toISOString(),
      created_at: lastWeek.toISOString()
    },
    {
      id: 'mock-patient-8',
      email: 'vikram.reddy@gmail.com',
      full_name: 'Vikram Reddy',
      role: 'Patient',
      phone: '+91 98765 43235',
      avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      date_of_birth: '1965-12-01',
      gender: 'Male',
      address: '77 Boat Club Road, RA Puram, Chennai',
      health_score: 58,
      health_status: 'Critical',
      last_health_assessment: now.toISOString(),
      created_at: lastWeek.toISOString()
    },

    // ── DOCTORS (8 across 7 specialties) ──
    {
      id: 'mock-doctor-id',
      email: 'doctor@medcare.com',
      full_name: 'Dr. John Smith',
      role: 'Doctor',
      phone: '+91 98765 43212',
      avatar_url: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      gender: 'Male',
      date_of_birth: '1982-08-21',
      address: 'Medcare Main Hospital Tower, Suite 402, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-2',
      email: 'sarah.jenkins@thani.com',
      full_name: 'Dr. Sarah Jenkins',
      role: 'Doctor',
      phone: '+91 98765 43220',
      avatar_url: 'https://images.unsplash.com/photo-1594824813575-816f1a8c3d22?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Female',
      date_of_birth: '1985-03-12',
      address: 'Cardiology Pavilion, Wing A, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-3',
      email: 'michael.chen@thani.com',
      full_name: 'Dr. Michael Chen',
      role: 'Doctor',
      phone: '+91 98765 43221',
      avatar_url: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      gender: 'Male',
      date_of_birth: '1979-11-04',
      address: 'Neuroscience Center, Floor 5, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-4',
      email: 'lisa.wong@thani.com',
      full_name: 'Dr. Lisa Wong',
      role: 'Doctor',
      phone: '+91 98765 43222',
      avatar_url: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=256',
      blood_group: 'AB+',
      gender: 'Female',
      date_of_birth: '1988-06-18',
      address: 'Maternal & Serenity Wing, Floor 3, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-5',
      email: 'arjun.mehta@thani.com',
      full_name: 'Dr. Arjun Mehta',
      role: 'Doctor',
      phone: '+91 98765 43223',
      avatar_url: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      gender: 'Male',
      date_of_birth: '1984-09-29',
      address: 'Internal Medicine OPD, Medcare Main Hospital',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-6',
      email: 'kavitha.subramanian@thani.com',
      full_name: 'Dr. Kavitha Subramanian',
      role: 'Doctor',
      phone: '+91 98765 43226',
      avatar_url: 'https://images.unsplash.com/photo-1651008376811-b90baee60c1f?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Female',
      date_of_birth: '1980-04-17',
      address: 'Orthopedics & Joint Center, Wing C, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-7',
      email: 'rohan.desai@thani.com',
      full_name: 'Dr. Rohan Desai',
      role: 'Doctor',
      phone: '+91 98765 43227',
      avatar_url: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      gender: 'Male',
      date_of_birth: '1986-12-08',
      address: 'Pediatrics Pavilion, Wing D, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-8',
      email: 'elena.rostova@thani.com',
      full_name: 'Dr. Elena Rostova',
      role: 'Doctor',
      phone: '+91 98765 43228',
      avatar_url: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A-',
      gender: 'Female',
      date_of_birth: '1987-07-03',
      address: 'Dermatology & Wellness Suite, Floor 2, Chennai',
      created_at: lastMonth.toISOString()
    },

    // ── NURSES (4) ──
    {
      id: 'mock-nurse-id',
      email: 'nurse@medcare.com',
      full_name: 'Nurse Clara Barton',
      role: 'Nurse',
      phone: '+91 98765 43213',
      avatar_url: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Female',
      date_of_birth: '1992-07-15',
      address: 'Staff Quarters B-12, Medcare Campus',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-nurse-2',
      email: 'rory.nurse@thani.com',
      full_name: 'Nurse Rory Williams',
      role: 'Nurse',
      phone: '+91 98765 43224',
      avatar_url: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      gender: 'Male',
      date_of_birth: '1994-01-22',
      address: 'Staff Quarters A-04, Medcare Campus',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-nurse-3',
      email: 'divya.nurse@thani.com',
      full_name: 'Nurse Divya Krishnan',
      role: 'Nurse',
      phone: '+91 98765 43236',
      avatar_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      gender: 'Female',
      date_of_birth: '1995-05-09',
      address: 'Staff Quarters C-08, Medcare Campus',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-nurse-4',
      email: 'samuel.nurse@thani.com',
      full_name: 'Nurse Samuel Joseph',
      role: 'Nurse',
      phone: '+91 98765 43237',
      avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O-',
      gender: 'Male',
      date_of_birth: '1990-10-18',
      address: 'ICU Staff Block, Medcare Campus',
      created_at: lastMonth.toISOString()
    },

    // ── AMBULANCE DRIVERS (3) ──
    {
      id: 'mock-driver-id',
      email: 'driver@medcare.com',
      full_name: 'Michael Driver',
      role: 'Ambulance Driver',
      phone: '+91 98765 43214',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      gender: 'Male',
      date_of_birth: '1989-12-05',
      address: 'Fleet Operations Unit, Medcare Ambulance Depot',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-driver-2',
      email: 'brian.driver@thani.com',
      full_name: "Brian O'Conner",
      role: 'Ambulance Driver',
      phone: '+91 98765 43225',
      avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      gender: 'Male',
      date_of_birth: '1991-04-16',
      address: 'North Division Emergency Bay, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-driver-3',
      email: 'suresh.driver@thani.com',
      full_name: 'Suresh Babu',
      role: 'Ambulance Driver',
      phone: '+91 98765 43238',
      avatar_url: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Male',
      date_of_birth: '1987-09-12',
      address: 'South Emergency Dispatch Station, Adyar, Chennai',
      created_at: lastMonth.toISOString()
    },

    // ── FAMILY MEMBERS (3) ──
    {
      id: 'mock-family-id',
      email: 'family@medcare.com',
      full_name: 'Sarah Family',
      role: 'Family',
      phone: '+91 98765 43211',
      avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=256',
      blood_group: 'O+',
      gender: 'Female',
      date_of_birth: '1994-10-30',
      address: '42 Serenity Boulevard, Green Glen, Chennai',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-family-2',
      email: 'david.family@medcare.com',
      full_name: 'David Patient',
      role: 'Family',
      phone: '+91 98765 43230',
      avatar_url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&q=80&w=256',
      blood_group: 'A+',
      gender: 'Male',
      date_of_birth: '1993-03-19',
      address: '42 Serenity Boulevard, Green Glen, Chennai',
      created_at: lastWeek.toISOString()
    },
    {
      id: 'mock-family-3',
      email: 'lakshmi.family@medcare.com',
      full_name: 'Lakshmi Sharma',
      role: 'Family',
      phone: '+91 98765 43239',
      avatar_url: 'https://images.unsplash.com/photo-1554151228-14d9def656e4?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Female',
      date_of_birth: '1970-06-08',
      address: '15 Ocean Breeze Apts, Besant Nagar, Chennai',
      created_at: lastMonth.toISOString()
    },

    // ── ADMIN (1) ──
    {
      id: 'mock-admin-id',
      email: 'admin@medcare.com',
      full_name: 'System Admin',
      role: 'Admin',
      phone: '+91 98765 43215',
      avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=256',
      blood_group: 'B+',
      gender: 'Male',
      date_of_birth: '1980-02-14',
      address: 'Medcare Executive Suite 101, Chennai',
      created_at: lastMonth.toISOString()
    }
  ];

  // 2. DOCTORS (Extended info for all 8 doctors)
  const doctors = [
    {
      id: 'mock-doctor-id',
      specialty: 'Cardiologist',
      experience_years: 14,
      fee: 150,
      rating: 4.9,
      reviews_count: 142,
      available: true,
      bio: 'Senior Interventional Cardiologist specializing in preventive heart health, coronary interventions, and echocardiography.',
      hospital: 'Medcare Main Hospital',
      tags: ['Preventive Cardiology', 'Heart Rhythm', 'Lipid Management'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-2',
      specialty: 'Cardiologist',
      experience_years: 11,
      fee: 140,
      rating: 4.9,
      reviews_count: 118,
      available: true,
      bio: 'Consultant Cardiologist focused on advanced non-invasive cardiac imaging and clinical vascular health.',
      hospital: 'Medcare Main Hospital',
      tags: ['Echocardiogram', 'Stress Test', 'Hypertension'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-3',
      specialty: 'Neurologist',
      experience_years: 16,
      fee: 180,
      rating: 4.8,
      reviews_count: 96,
      available: true,
      bio: 'Chief Neurologist leading clinical trials in neuroprotection, migraine therapy, and peripheral neuropathies.',
      hospital: 'Medcare Main Hospital',
      tags: ['Neurology', 'EEG', 'Migraine Care'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-4',
      specialty: 'Gynecologist',
      experience_years: 12,
      fee: 130,
      rating: 4.9,
      reviews_count: 156,
      available: true,
      bio: 'Consultant Obstetrician & Gynecologist dedicated to serene prenatal care, high-risk maternity, and natural birth support.',
      hospital: 'Medcare Main Hospital',
      tags: ['Maternity Care', 'Obstetric Ultrasound', 'Prenatal Wellness'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-5',
      specialty: 'General Physician',
      experience_years: 15,
      fee: 90,
      rating: 4.7,
      reviews_count: 184,
      available: true,
      bio: 'Lead Primary Care Specialist handling complex chronic disease management, diabetes reversal, and geriatric medicine.',
      hospital: 'Medcare Main Hospital',
      tags: ['Primary Care', 'Diabetes', 'Health Screening'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-6',
      specialty: 'Orthopedist',
      experience_years: 13,
      fee: 160,
      rating: 4.8,
      reviews_count: 127,
      available: true,
      bio: 'Joint Replacement & Sports Injury Surgeon specializing in arthroscopic knee reconstruction and spine rehabilitation.',
      hospital: 'Medcare Main Hospital',
      tags: ['Sports Medicine', 'Joint Replacement', 'Physiotherapy'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-7',
      specialty: 'Pediatrician',
      experience_years: 10,
      fee: 110,
      rating: 4.9,
      reviews_count: 204,
      available: true,
      bio: 'Board-certified Pediatrician passionate about neonatal wellness, childhood immunization, and developmental pediatrics.',
      hospital: 'Medcare Main Hospital',
      tags: ['Neonatology', 'Immunization', 'Child Nutrition'],
      created_at: lastMonth.toISOString()
    },
    {
      id: 'mock-doctor-8',
      specialty: 'Dermatologist',
      experience_years: 9,
      fee: 120,
      rating: 4.8,
      reviews_count: 139,
      available: true,
      bio: 'Clinical Dermatologist specializing in eczema, autoimmune skin disorders, and evidence-based dermatologic care.',
      hospital: 'Medcare Main Hospital',
      tags: ['Clinical Dermatology', 'Allergy Patch Test', 'Skin Care'],
      created_at: lastMonth.toISOString()
    }
  ];

  // 3. APPOINTMENTS (14 realistic appointments: Today, Tomorrow, Next Week, Completed, Cancelled)
  const appointments = [
    // ── TODAY (gives Dr. John Smith & Alex Patient live same-day schedule!) ──
    {
      id: 'apt-001',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(0, 11, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'Routine Cardiovascular & Blood Pressure Review',
      notes: 'Please bring your recent fasting lipid blood report.',
      location: 'Cardiology Pavilion - Wing A, Room 204',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-002',
      patient_id: 'mock-patient-8',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(0, 14, 30).toISOString(),
      duration_min: 45,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'Urgent Post-Angioplasty Telemetry & Arrhythmia Follow-up',
      notes: 'Bring Holter monitor readings and discharge summary.',
      location: 'Cardiology ICU Consult Suite 201',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-003',
      patient_id: 'mock-patient-4',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(0, 16, 0).toISOString(),
      duration_min: 30,
      type: 'Online',
      status: 'upcoming',
      reason: 'Hypertension Medication Titration & Home BP Review',
      notes: 'Review 14-day morning and evening BP diary.',
      location: 'Virtual Serenity Consultation Room',
      meeting_link: 'https://meet.medcare.com/apt-cardio-40912',
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },

    // ── TOMORROW & UPCOMING WEEK ──
    {
      id: 'apt-004',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-4',
      scheduled_at: offsetDate(1, 10, 30).toISOString(),
      duration_min: 45,
      type: 'Online',
      status: 'upcoming',
      reason: '28-Week Third Trimester Ultrasound & Health Consultation',
      notes: 'Review fetal kick logs and prenatal vitamin compliance.',
      location: 'Virtual Serenity Consultation Room',
      meeting_link: 'https://meet.medcare.com/apt-maternity-88219',
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-005',
      patient_id: 'mock-patient-2',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(1, 15, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'Post-operative Cardiac Stress Evaluation',
      notes: 'Check ECG and treadmill exercise tolerance.',
      location: 'Cardiology Pavilion - Wing A, Room 204',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-006',
      patient_id: 'mock-patient-3',
      doctor_id: 'mock-doctor-4',
      scheduled_at: offsetDate(1, 11, 30).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'Routine Obstetric Ultrasound Screening',
      notes: 'Second trimester anatomy scan review.',
      location: 'Maternity Wing - Floor 3',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-007',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-3',
      scheduled_at: offsetDate(4, 11, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'Tension Headache & Sleep Quality Consultation',
      notes: 'Evaluate mild trimester-related insomnia and ergonomic posture.',
      location: 'Neuroscience Center - Floor 5, Room 512',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-008',
      patient_id: 'mock-patient-6',
      doctor_id: 'mock-doctor-6',
      scheduled_at: offsetDate(2, 10, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: 'ACL Arthroscopy 6-Week Mobility Check',
      notes: 'Assess knee flexion range and physiotherapy progression.',
      location: 'Orthopedics Wing C, Room 302',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-009',
      patient_id: 'mock-patient-5',
      doctor_id: 'mock-doctor-4',
      scheduled_at: offsetDate(3, 14, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'upcoming',
      reason: '22-Week Prenatal Anomaly Scan Review',
      notes: 'Discuss glucose tolerance screening schedule.',
      location: 'Maternity Wing - Floor 3',
      meeting_link: null,
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'apt-010',
      patient_id: 'mock-patient-7',
      doctor_id: 'mock-doctor-8',
      scheduled_at: offsetDate(2, 16, 30).toISOString(),
      duration_min: 20,
      type: 'Online',
      status: 'upcoming',
      reason: 'Seasonal Allergic Dermatitis Follow-up',
      notes: 'Review topical moisturizer response.',
      location: 'Virtual Serenity Consultation Room',
      meeting_link: 'https://meet.medcare.com/apt-derm-55102',
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },

    // ── COMPLETED APPOINTMENTS (linked to prescriptions so View Summary works!) ──
    {
      id: 'apt-011',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(-7, 11, 0).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'completed',
      reason: 'Annual Preventive Cardiology & Lipid Assessment',
      notes: 'Resting ECG normal. Started low-dose statin and Vitamin D3 replenishment.',
      location: 'Cardiology Pavilion - Wing A, Room 204',
      meeting_link: null,
      created_at: lastMonth.toISOString(),
      updated_at: lastWeek.toISOString()
    },
    {
      id: 'apt-012',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-5',
      scheduled_at: offsetDate(-14, 9, 30).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'completed',
      reason: 'General Health & Seasonal Allergy Assessment',
      notes: 'Prescribed mild antihistamine and advised steam inhalation.',
      location: 'Internal Medicine OPD, Room 108',
      meeting_link: null,
      created_at: lastMonth.toISOString(),
      updated_at: offsetDate(-14, 10, 0).toISOString()
    },
    {
      id: 'apt-013',
      patient_id: 'mock-patient-2',
      doctor_id: 'mock-doctor-id',
      scheduled_at: offsetDate(-5, 13, 30).toISOString(),
      duration_min: 30,
      type: 'In-Person',
      status: 'completed',
      reason: 'Routine Post-Stent Cardiac Checkup',
      notes: 'Ejection fraction stable at 58%. Continue dual antiplatelet therapy.',
      location: 'Cardiology Pavilion - Wing A, Room 204',
      meeting_link: null,
      created_at: lastMonth.toISOString(),
      updated_at: offsetDate(-5, 14, 0).toISOString()
    },

    // ── CANCELLED APPOINTMENT (so Cancelled tab has data too) ──
    {
      id: 'apt-014',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-8',
      scheduled_at: offsetDate(-3, 17, 0).toISOString(),
      duration_min: 20,
      type: 'Online',
      status: 'cancelled',
      reason: 'Routine Skin Checkup (Rescheduled by Patient)',
      notes: 'Patient requested rescheduling after maternity scan.',
      location: 'Virtual Consultation Room',
      meeting_link: null,
      created_at: lastWeek.toISOString(),
      updated_at: offsetDate(-4, 12, 0).toISOString()
    }
  ];

  // 4. PRESCRIPTIONS & MEDICINES (7 prescriptions across multiple patients)
  const prescriptions = [
    {
      id: 'rx-001',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      appointment_id: 'apt-011',
      diagnosis: 'Mild Cardiovascular Exertion & Vitamin D Insufficiency',
      notes: 'Maintain low-sodium Mediterranean diet. Continue 30 mins brisk walking. Retest lipids in 8 weeks.',
      issued_at: offsetDate(-7, 11, 30).toISOString(),
      created_at: offsetDate(-7, 11, 30).toISOString(),
      medicines: [
        {
          id: 'med-001',
          prescription_id: 'rx-001',
          name: 'Atorvastatin',
          dosage: '20mg',
          frequency: 'Once Daily (Night)',
          duration: '30',
          notes: 'Take after dinner before sleep'
        },
        {
          id: 'med-002',
          prescription_id: 'rx-001',
          name: 'Metoprolol Succinate',
          dosage: '25mg',
          frequency: 'Once Daily (Morning)',
          duration: '30',
          notes: 'Take after breakfast'
        },
        {
          id: 'med-003',
          prescription_id: 'rx-001',
          name: 'Vitamin D3 (Cholecalciferol)',
          dosage: '60,000 IU',
          frequency: 'Once Weekly (Sundays)',
          duration: '56',
          notes: 'Take with milk after lunch'
        }
      ]
    },
    {
      id: 'rx-002',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-4',
      appointment_id: null,
      diagnosis: 'Gestational Prenatal Wellness — 28th Week',
      notes: 'Stay hydrated with at least 3 liters of water daily. Record fetal kick count after main meals.',
      issued_at: offsetDate(-3, 10, 0).toISOString(),
      created_at: offsetDate(-3, 10, 0).toISOString(),
      medicines: [
        {
          id: 'med-004',
          prescription_id: 'rx-002',
          name: 'Prenatal Multivitamin with DHA',
          dosage: '1 Capsule',
          frequency: 'Once Daily (Morning)',
          duration: '60',
          notes: 'Take after breakfast'
        },
        {
          id: 'med-005',
          prescription_id: 'rx-002',
          name: 'Calcium Citrate + Vitamin D3',
          dosage: '500mg',
          frequency: 'Twice Daily',
          duration: '60',
          notes: 'Take after lunch and dinner'
        },
        {
          id: 'med-006',
          prescription_id: 'rx-002',
          name: 'Ferrous Ascorbate (Iron Supplement)',
          dosage: '100mg',
          frequency: 'Once Daily (Evening)',
          duration: '30',
          notes: 'Take with orange juice or water; avoid dairy within 1 hour'
        }
      ]
    },
    {
      id: 'rx-003',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-5',
      appointment_id: 'apt-012',
      diagnosis: 'Seasonal Allergic Rhinitis & Mild Acid Reflux',
      notes: 'Avoid cold beverages and pollen exposure during early mornings.',
      issued_at: offsetDate(-14, 10, 0).toISOString(),
      created_at: offsetDate(-14, 10, 0).toISOString(),
      medicines: [
        {
          id: 'med-007',
          prescription_id: 'rx-003',
          name: 'Cetirizine',
          dosage: '10mg',
          frequency: 'Once Daily (Bedtime)',
          duration: '10',
          notes: 'Take at night; may cause mild drowsiness'
        },
        {
          id: 'med-008',
          prescription_id: 'rx-003',
          name: 'Pantoprazole',
          dosage: '40mg',
          frequency: 'Once Daily (Before Breakfast)',
          duration: '14',
          notes: 'Take 30 minutes prior to morning meal'
        }
      ]
    },
    {
      id: 'rx-004',
      patient_id: 'mock-patient-2',
      doctor_id: 'mock-doctor-id',
      appointment_id: 'apt-013',
      diagnosis: 'Coronary Artery Disease — Post-Stent Maintenance',
      notes: 'Strict compliance with antiplatelet therapy. Follow-up echocardiogram in 3 months.',
      issued_at: offsetDate(-5, 14, 15).toISOString(),
      created_at: offsetDate(-5, 14, 15).toISOString(),
      medicines: [
        {
          id: 'med-009',
          prescription_id: 'rx-004',
          name: 'Clopidogrel + Aspirin',
          dosage: '75mg / 75mg',
          frequency: 'Once Daily (After Lunch)',
          duration: '90',
          notes: 'Do not miss doses; report unusual bruising'
        },
        {
          id: 'med-010',
          prescription_id: 'rx-004',
          name: 'Atorvastatin',
          dosage: '40mg',
          frequency: 'Once Daily (Night)',
          duration: '90',
          notes: 'Take after dinner'
        },
        {
          id: 'med-011',
          prescription_id: 'rx-004',
          name: 'Ramipril',
          dosage: '5mg',
          frequency: 'Once Daily (Morning)',
          duration: '90',
          notes: 'Monitor blood pressure twice weekly'
        }
      ]
    },
    {
      id: 'rx-005',
      patient_id: 'mock-patient-4',
      doctor_id: 'mock-doctor-5',
      appointment_id: null,
      diagnosis: 'Type 2 Diabetes Mellitus & Essential Hypertension',
      notes: 'Target fasting glucose < 110 mg/dL. Reduce refined carbohydrates and walk 40 minutes daily.',
      issued_at: offsetDate(-6, 16, 0).toISOString(),
      created_at: offsetDate(-6, 16, 0).toISOString(),
      medicines: [
        {
          id: 'med-012',
          prescription_id: 'rx-005',
          name: 'Metformin',
          dosage: '500mg',
          frequency: 'Twice Daily (Breakfast & Dinner)',
          duration: '60',
          notes: 'Take immediately after meals'
        },
        {
          id: 'med-013',
          prescription_id: 'rx-005',
          name: 'Telmisartan',
          dosage: '40mg',
          frequency: 'Once Daily (Morning)',
          duration: '60',
          notes: 'Take at the same time daily'
        }
      ]
    },
    {
      id: 'rx-006',
      patient_id: 'mock-patient-6',
      doctor_id: 'mock-doctor-6',
      appointment_id: null,
      diagnosis: 'Post-Arthroscopic ACL Reconstruction Recovery',
      notes: 'Continue ice compression 15 mins after physiotherapy exercises. Use knee brace while walking.',
      issued_at: offsetDate(-4, 12, 0).toISOString(),
      created_at: offsetDate(-4, 12, 0).toISOString(),
      medicines: [
        {
          id: 'med-014',
          prescription_id: 'rx-006',
          name: 'Ibuprofen',
          dosage: '400mg',
          frequency: 'Twice Daily (As Needed)',
          duration: '7',
          notes: 'Take strictly after meals for joint soreness'
        },
        {
          id: 'med-015',
          prescription_id: 'rx-006',
          name: 'Calcium + Collagen Peptide',
          dosage: '1 Sachet',
          frequency: 'Once Daily',
          duration: '30',
          notes: 'Mix in lukewarm water after breakfast'
        }
      ]
    },
    {
      id: 'rx-007',
      patient_id: 'mock-patient-8',
      doctor_id: 'mock-doctor-id',
      appointment_id: null,
      diagnosis: 'Paroxysmal Atrial Fibrillation & Heart Failure Stabilization',
      notes: 'Strict fluid limit 1.5L/day. Weigh daily each morning and report gain > 1.5kg in 48 hours.',
      issued_at: offsetDate(-2, 18, 0).toISOString(),
      created_at: offsetDate(-2, 18, 0).toISOString(),
      medicines: [
        {
          id: 'med-016',
          prescription_id: 'rx-007',
          name: 'Apixaban',
          dosage: '5mg',
          frequency: 'Twice Daily',
          duration: '30',
          notes: 'Anticoagulant — take every 12 hours strictly'
        },
        {
          id: 'med-017',
          prescription_id: 'rx-007',
          name: 'Bisoprolol',
          dosage: '2.5mg',
          frequency: 'Once Daily (Morning)',
          duration: '30',
          notes: 'Hold if resting pulse < 55 bpm and notify clinic'
        }
      ]
    }
  ];

  // 5. MEDICAL REPORTS (10 rich reports matching filter types: 'Lab Result', 'Imaging', 'Consultation')
  const reports = [
    {
      id: 'rep-001',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      title: 'Complete Hemogram (CBC with ESR)',
      type: 'Lab Result',
      status: 'Final',
      file_url: '',
      notes: 'Hemoglobin 12.8 g/dL (Normal). WBC count 7,200/mcL. Platelet count 245,000/mcL. Normal inflammatory markers.',
      results: [
        { name: 'Hemoglobin (Hb)', value: '12.8 g/dL', range: '12.0 - 15.5 g/dL', status: 'Normal' },
        { name: 'Total WBC Count', value: '7,200 /mcL', range: '4,500 - 11,000 /mcL', status: 'Normal' },
        { name: 'Platelet Count', value: '245,000 /mcL', range: '150,000 - 450,000 /mcL', status: 'Normal' },
        { name: 'ESR (Westergren)', value: '14 mm/hr', range: '0 - 20 mm/hr', status: 'Normal' },
        { name: 'Serum Ferritin', value: '48 ng/mL', range: '15 - 150 ng/mL', status: 'Optimal' }
      ],
      report_date: offsetDate(-3).toISOString().split('T')[0],
      created_at: offsetDate(-3, 14, 0).toISOString()
    },
    {
      id: 'rep-002',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-4',
      title: '24-Week Obstetric Fetal Ultrasound',
      type: 'Imaging',
      status: 'Verified',
      file_url: '',
      notes: 'Single live intrauterine fetus in active cephalic lie. Estimated fetal weight 680g. Amniotic fluid index 14.2 cm (Normal). No anatomical anomalies noted.',
      results: [
        { name: 'Fetal Heart Rate', value: '148 bpm', range: '120 - 160 bpm', status: 'Normal' },
        { name: 'Estimated Fetal Weight', value: '680 g', range: '600 - 750 g', status: '54th %ile' },
        { name: 'Amniotic Fluid Index', value: '14.2 cm', range: '8.0 - 24.0 cm', status: 'Normal' },
        { name: 'Placental Position', value: 'Posterior Upper', range: 'Clear of Os', status: 'Normal' }
      ],
      report_date: offsetDate(-12).toISOString().split('T')[0],
      created_at: offsetDate(-12, 11, 30).toISOString()
    },
    {
      id: 'rep-003',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      title: '12-Lead Electrocardiogram (ECG) Evaluation',
      type: 'Consultation',
      status: 'Final',
      file_url: '',
      notes: 'Normal sinus rhythm at 74 bpm. PR interval 146 ms, QRS duration 88 ms. No ischemic changes or ST segment elevations.',
      results: [
        { name: 'Ventricular Rate', value: '74 bpm', range: '60 - 100 bpm', status: 'Normal' },
        { name: 'PR Interval', value: '146 ms', range: '120 - 200 ms', status: 'Normal' },
        { name: 'QRS Duration', value: '88 ms', range: '80 - 120 ms', status: 'Normal' },
        { name: 'QTc Interval', value: '412 ms', range: '< 460 ms', status: 'Normal' }
      ],
      report_date: offsetDate(-18).toISOString().split('T')[0],
      created_at: offsetDate(-18, 16, 0).toISOString()
    },
    {
      id: 'rep-004',
      patient_id: 'mock-patient-id',
      doctor_id: 'mock-doctor-id',
      title: 'Comprehensive Lipid & Thyroid Profile',
      type: 'Lab Result',
      status: 'Final',
      file_url: '',
      notes: 'Total Cholesterol: 182 mg/dL. Triglycerides: 128 mg/dL. HDL: 56 mg/dL. LDL: 100 mg/dL. TSH euthyroid at 2.1 mIU/L.',
      results: [
        { name: 'Total Cholesterol', value: '182 mg/dL', range: '< 200 mg/dL', status: 'Desirable' },
        { name: 'LDL Cholesterol', value: '100 mg/dL', range: '< 100 mg/dL', status: 'Optimal' },
        { name: 'HDL Cholesterol', value: '56 mg/dL', range: '> 50 mg/dL', status: 'Protective' },
        { name: 'Triglycerides', value: '128 mg/dL', range: '< 150 mg/dL', status: 'Normal' },
        { name: 'Serum TSH', value: '2.10 mIU/L', range: '0.4 - 4.0 mIU/L', status: 'Normal' }
      ],
      report_date: offsetDate(-25).toISOString().split('T')[0],
      created_at: offsetDate(-25, 9, 45).toISOString()
    },
    {
      id: 'rep-005',
      patient_id: 'mock-patient-2',
      doctor_id: 'mock-doctor-id',
      title: '2D Transthoracic Echocardiogram',
      type: 'Imaging',
      status: 'Final',
      file_url: '',
      notes: 'Preserved left ventricular systolic function (LVEF 58%). Mild concentric LVH. No pericardial effusion or valvular regurgitation.',
      results: [
        { name: 'LVEF (Simpson)', value: '58 %', range: '55 - 70 %', status: 'Normal' },
        { name: 'E/A Ratio', value: '1.1', range: '0.8 - 2.0', status: 'Normal' },
        { name: 'PASP', value: '26 mmHg', range: '< 35 mmHg', status: 'Normal' }
      ],
      report_date: offsetDate(-5).toISOString().split('T')[0],
      created_at: offsetDate(-5, 13, 0).toISOString()
    },
    {
      id: 'rep-006',
      patient_id: 'mock-patient-2',
      doctor_id: 'mock-doctor-id',
      title: 'Cardiac Biomarkers & Renal Function Panel',
      type: 'Lab Result',
      status: 'Final',
      file_url: '',
      notes: 'High-sensitivity Troponin I within normal limits. Serum creatinine 0.94 mg/dL, eGFR > 85.',
      results: [
        { name: 'hs-Troponin I', value: '4.2 ng/L', range: '< 19.0 ng/L', status: 'Normal' },
        { name: 'Serum Creatinine', value: '0.94 mg/dL', range: '0.7 - 1.3 mg/dL', status: 'Normal' },
        { name: 'Potassium (K+)', value: '4.3 mmol/L', range: '3.5 - 5.1 mmol/L', status: 'Normal' }
      ],
      report_date: offsetDate(-6).toISOString().split('T')[0],
      created_at: offsetDate(-6, 10, 30).toISOString()
    },
    {
      id: 'rep-007',
      patient_id: 'mock-patient-4',
      doctor_id: 'mock-doctor-5',
      title: 'HbA1c & Fasting Glucose Metabolic Panel',
      type: 'Lab Result',
      status: 'Final',
      file_url: '',
      notes: 'HbA1c improved from 7.4% to 6.7% on Metformin 500mg BID. Continue dietary compliance and repeat in 3 months.',
      results: [
        { name: 'HbA1c (Glycated Hb)', value: '6.7 %', range: '< 6.5 % (Target < 7.0%)', status: 'Borderline' },
        { name: 'Fasting Blood Glucose', value: '114 mg/dL', range: '70 - 100 mg/dL', status: 'Mildly Elevated' },
        { name: 'Post-Prandial Glucose', value: '148 mg/dL', range: '< 140 mg/dL', status: 'Borderline' }
      ],
      report_date: offsetDate(-4).toISOString().split('T')[0],
      created_at: offsetDate(-4, 9, 0).toISOString()
    },
    {
      id: 'rep-008',
      patient_id: 'mock-patient-6',
      doctor_id: 'mock-doctor-6',
      title: 'Right Knee MRI — Post-Op ACL Assessment',
      type: 'Imaging',
      status: 'Final',
      file_url: '',
      notes: 'Intact ACL graft with good femoral and tibial tunnel placement. Minimal residual joint effusion resolving as expected.',
      results: [
        { name: 'ACL Graft Integrity', value: 'Intact', range: 'Continuous Fibers', status: 'Normal' },
        { name: 'Meniscal Tears', value: 'None', range: 'Absent', status: 'Normal' },
        { name: 'Joint Effusion', value: 'Minimal', range: 'Expected Post-Op', status: 'Recovering' }
      ],
      report_date: offsetDate(-8).toISOString().split('T')[0],
      created_at: offsetDate(-8, 15, 0).toISOString()
    },
    {
      id: 'rep-009',
      patient_id: 'mock-patient-3',
      doctor_id: 'mock-doctor-4',
      title: 'Prenatal Consultation & First-Trimester Screening',
      type: 'Consultation',
      status: 'Final',
      file_url: '',
      notes: 'Low-risk nuchal translucency screening. Blood pressure and urine protein completely clear.',
      results: [
        { name: 'Nuchal Translucency', value: '1.4 mm', range: '< 3.0 mm', status: 'Low Risk' },
        { name: 'Urine Protein', value: 'Negative', range: 'Negative', status: 'Normal' }
      ],
      report_date: offsetDate(-10).toISOString().split('T')[0],
      created_at: offsetDate(-10, 12, 0).toISOString()
    },
    {
      id: 'rep-010',
      patient_id: 'mock-patient-8',
      doctor_id: 'mock-doctor-id',
      title: '24-Hour Holter Telemetry Consultation Report',
      type: 'Consultation',
      status: 'Reviewed',
      file_url: '',
      notes: 'Two brief self-terminating paroxysmal AFib episodes detected (max HR 118 bpm). Rate well controlled after Bisoprolol initiation.',
      results: [
        { name: 'Mean Heart Rate', value: '76 bpm', range: '60 - 100 bpm', status: 'Controlled' },
        { name: 'Max Heart Rate', value: '118 bpm', range: '< 120 bpm', status: 'Monitored' },
        { name: 'AFib Burden', value: '3.2 %', range: '< 5 %', status: 'Actionable' }
      ],
      report_date: offsetDate(-2).toISOString().split('T')[0],
      created_at: offsetDate(-2, 17, 15).toISOString()
    }
  ];

  // 6. MESSAGES (18 messages across Patient, Doctor, Nurse, Family threads)
  const messages = [
    // Alex Patient <-> Dr. John Smith
    {
      id: 'msg-001',
      sender_id: 'mock-patient-id',
      receiver_id: 'mock-doctor-id',
      content: 'Good morning Dr. Smith! I have taken the prescribed Metoprolol 25mg dosage for 5 days now and feel much calmer.',
      created_at: new Date(now.getTime() - 36 * 3600000).toISOString()
    },
    {
      id: 'msg-002',
      sender_id: 'mock-doctor-id',
      receiver_id: 'mock-patient-id',
      content: 'Good morning Alex! That is very reassuring. Please keep recording your morning resting pulse in the vitals tracker.',
      created_at: new Date(now.getTime() - 35 * 3600000).toISOString()
    },
    {
      id: 'msg-003',
      sender_id: 'mock-patient-id',
      receiver_id: 'mock-doctor-id',
      content: 'Will do doctor! I just logged my vitals today: 120/80 mmHg and pulse 72 bpm.',
      created_at: new Date(now.getTime() - 12 * 3600000).toISOString()
    },
    {
      id: 'msg-004',
      sender_id: 'mock-doctor-id',
      receiver_id: 'mock-patient-id',
      content: 'Excellent readings. Looking forward to our follow-up review today at 11:00 AM.',
      created_at: new Date(now.getTime() - 4 * 3600000).toISOString()
    },

    // Alex Patient <-> Dr. Lisa Wong
    {
      id: 'msg-005',
      sender_id: 'mock-patient-id',
      receiver_id: 'mock-doctor-4',
      content: 'Hi Dr. Wong, the baby has been super active this week — counted 16 kicks after dinner yesterday!',
      created_at: new Date(now.getTime() - 20 * 3600000).toISOString()
    },
    {
      id: 'msg-006',
      sender_id: 'mock-doctor-4',
      receiver_id: 'mock-patient-id',
      content: 'Wonderful news Alex! That is a great sign of fetal well-being. See you on our video consult tomorrow at 10:30 AM.',
      created_at: new Date(now.getTime() - 18 * 3600000).toISOString()
    },

    // Alex Patient <-> Nurse Clara
    {
      id: 'msg-007',
      sender_id: 'mock-nurse-id',
      receiver_id: 'mock-patient-id',
      content: 'Hi Alex, Nurse Clara here. Just a gentle reminder to take your evening iron tablet with citrus juice for maximum absorption!',
      created_at: new Date(now.getTime() - 6 * 3600000).toISOString()
    },
    {
      id: 'msg-008',
      sender_id: 'mock-patient-id',
      receiver_id: 'mock-nurse-id',
      content: 'Thank you Clara! I just took it with fresh orange juice as suggested.',
      created_at: new Date(now.getTime() - 5 * 3600000).toISOString()
    },

    // Alex Patient <-> Sarah Family
    {
      id: 'msg-009',
      sender_id: 'mock-family-id',
      receiver_id: 'mock-patient-id',
      content: 'Hey Alex! I saw your new CBC lab report uploaded — hemoglobin looks great! Need a ride to your cardiology appointment today?',
      created_at: new Date(now.getTime() - 3 * 3600000).toISOString()
    },
    {
      id: 'msg-010',
      sender_id: 'mock-patient-id',
      receiver_id: 'mock-family-id',
      content: 'Thanks Sarah! Yes, pickup at 10:15 AM would be amazing.',
      created_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    },

    // John Doe <-> Dr. John Smith (gives Doctor multiple patient chat threads!)
    {
      id: 'msg-011',
      sender_id: 'mock-patient-2',
      receiver_id: 'mock-doctor-id',
      content: 'Dr. Smith, I completed my 2D Echocardiogram at Wing A. Should I continue Ramipril 5mg before tomorrow’s stress test?',
      created_at: new Date(now.getTime() - 15 * 3600000).toISOString()
    },
    {
      id: 'msg-012',
      sender_id: 'mock-doctor-id',
      receiver_id: 'mock-patient-2',
      content: 'Hi John, yes please take your regular morning Ramipril with a light breakfast. Avoid caffeine 4 hours before the test.',
      created_at: new Date(now.getTime() - 14 * 3600000).toISOString()
    },

    // Ravi Kumar <-> Dr. John Smith
    {
      id: 'msg-013',
      sender_id: 'mock-patient-4',
      receiver_id: 'mock-doctor-id',
      content: 'Good morning Doctor. My morning BP readings averaged 134/86 this week. Ready for our 4 PM tele-consult.',
      created_at: new Date(now.getTime() - 5 * 3600000).toISOString()
    },
    {
      id: 'msg-014',
      sender_id: 'mock-doctor-id',
      receiver_id: 'mock-patient-4',
      content: 'Great progress Ravi! We will review whether to keep your current dose steady on today’s call.',
      created_at: new Date(now.getTime() - 4 * 3600000).toISOString()
    },

    // Vikram Reddy <-> Dr. John Smith
    {
      id: 'msg-015',
      sender_id: 'mock-patient-8',
      receiver_id: 'mock-doctor-id',
      content: 'Doctor, my resting heart rate dropped to 66 bpm today and I have no palpitations since starting Bisoprolol.',
      created_at: new Date(now.getTime() - 7 * 3600000).toISOString()
    },
    {
      id: 'msg-016',
      sender_id: 'mock-doctor-id',
      receiver_id: 'mock-patient-8',
      content: 'That is the exact response we wanted, Vikram. We will review your Holter telemetry strips together at 2:30 PM.',
      created_at: new Date(now.getTime() - 6 * 3600000).toISOString()
    },

    // John Doe <-> Sarah Family
    {
      id: 'msg-017',
      sender_id: 'mock-family-id',
      receiver_id: 'mock-patient-2',
      content: 'Dad, did you take your afternoon Clopidogrel tablet? Let me know if you need a prescription refill.',
      created_at: new Date(now.getTime() - 9 * 3600000).toISOString()
    },
    {
      id: 'msg-018',
      sender_id: 'mock-patient-2',
      receiver_id: 'mock-family-id',
      content: 'Just took it right after lunch! Still have plenty of stock for this month.',
      created_at: new Date(now.getTime() - 8 * 3600000).toISOString()
    }
  ];

  // 7. EMERGENCIES / SOS & AMBULANCE BOOKINGS (7 records across pending, dispatched, completed, cancelled)
  const emergencies = [
    // Active dispatched SOS for mock-patient-id (within 2h window -> visible on Patient SOS banner + Driver Active Case)
    {
      id: 'sos-001',
      patient_id: 'mock-patient-id',
      driver_id: 'mock-driver-id',
      latitude: 13.0827,
      longitude: 80.2707,
      address: '42 Serenity Boulevard, Green Glen, Chennai',
      type: 'ALS Ambulance',
      priority: 'P1',
      status: 'dispatched',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Main Hospital Emergency Wing',
        user_notes: 'Sudden chest tightness and shortness of breath — ALS telemetry requested',
        caller_relationship: 'Self',
        ambulance_unit: 'Medic-04 (Advanced Life Support Unit)',
        assigned_driver_name: 'Michael Driver',
        driver_phone: '+91 98765 43214'
      }),
      eta_minutes: 5,
      created_at: new Date(now.getTime() - 15 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 10 * 60000).toISOString()
    },
    // PENDING unassigned P1 SOS (visible in DriverDashboard Incoming, DriverRequests, AmbulanceBookings Available, AdminEmergencies)
    {
      id: 'sos-002',
      patient_id: 'mock-patient-8',
      driver_id: null,
      latitude: 13.0285,
      longitude: 80.2562,
      address: '77 Boat Club Road, RA Puram, Chennai',
      type: 'ALS Ambulance',
      priority: 'P1',
      status: 'pending',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Main Hospital Cardiac Emergency',
        user_notes: 'Elderly cardiac patient experiencing dizziness and irregular pulse (126 bpm). Oxygen support needed.'
      }),
      eta_minutes: 8,
      created_at: new Date(now.getTime() - 6 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 6 * 60000).toISOString()
    },
    // PENDING unassigned P2 scheduled BLS booking
    {
      id: 'sos-003',
      patient_id: 'mock-patient-6',
      driver_id: null,
      latitude: 12.9815,
      longitude: 80.2180,
      address: '54 Palm Residency, Velachery, Chennai',
      type: 'BLS Ambulance',
      priority: 'P2',
      status: 'pending',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Orthopedics Wing C, Chennai',
        scheduled_at: offsetDate(1, 9, 30).toISOString(),
        user_notes: 'Post-op ACL surgery patient requires stretcher-assisted transfer for follow-up exam.'
      }),
      eta_minutes: 12,
      created_at: new Date(now.getTime() - 25 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 25 * 60000).toISOString()
    },
    // PENDING scheduled PTV booking for mock-patient-id (shows "Waiting for driver assignment" + Cancel on BookAmbulance)
    {
      id: 'sos-004',
      patient_id: 'mock-patient-id',
      driver_id: null,
      latitude: 13.0827,
      longitude: 80.2707,
      address: '42 Serenity Boulevard, Green Glen, Chennai',
      type: 'PTV Transport',
      priority: 'P3',
      status: 'pending',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Maternity Wing, Floor 3, Chennai',
        scheduled_at: offsetDate(4, 10, 0).toISOString(),
        user_notes: 'Comfortable non-emergency transfer for 3rd trimester clinic visit.'
      }),
      eta_minutes: null,
      created_at: new Date(now.getTime() - 45 * 60000).toISOString(),
      updated_at: new Date(now.getTime() - 45 * 60000).toISOString()
    },
    // COMPLETED trip for mock-driver-id (shows in Driver Trips Today + My Trip History)
    {
      id: 'sos-005',
      patient_id: 'mock-patient-4',
      driver_id: 'mock-driver-id',
      latitude: 13.0850,
      longitude: 80.2101,
      address: '214 Anna Nagar West, Chennai',
      type: 'BLS Ambulance',
      priority: 'P2',
      status: 'completed',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Main Hospital Emergency Wing',
        user_notes: 'Severe hypoglycemia episode stabilized en route with IV dextrose.'
      }),
      eta_minutes: 0,
      created_at: new Date(now.getTime() - 4 * 3600000).toISOString(),
      updated_at: new Date(now.getTime() - 3 * 3600000).toISOString()
    },
    // COMPLETED trip #2 for mock-driver-id
    {
      id: 'sos-006',
      patient_id: 'mock-patient-2',
      driver_id: 'mock-driver-id',
      latitude: 13.0067,
      longitude: 80.2565,
      address: '88 Lakeview Enclave, Adyar, Chennai',
      type: 'ALS Ambulance',
      priority: 'P1',
      status: 'completed',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Main Hospital Cardiac Cath Lab',
        user_notes: 'Routine post-stent transfer completed safely with continuous ECG.'
      }),
      eta_minutes: 0,
      created_at: new Date(now.getTime() - 2 * 86400000).toISOString(),
      updated_at: new Date(now.getTime() - 2 * 86400000 + 35 * 60000).toISOString()
    },
    // COMPLETED trip for mock-driver-2
    {
      id: 'sos-007',
      patient_id: 'mock-patient-5',
      driver_id: 'mock-driver-2',
      latitude: 13.0368,
      longitude: 80.2676,
      address: '9 Lotus Court, Mylapore, Chennai',
      type: 'PTV Transport',
      priority: 'P2',
      status: 'completed',
      notes: JSON.stringify({
        dropoff_address: 'Medcare Maternity Pavilion, Chennai',
        user_notes: 'Scheduled prenatal checkup transfer.'
      }),
      eta_minutes: 0,
      created_at: new Date(now.getTime() - 3 * 86400000).toISOString(),
      updated_at: new Date(now.getTime() - 3 * 86400000 + 40 * 60000).toISOString()
    }
  ];

  // 8. NURSE TASKS (10 tasks across nurses and patients)
  const nurse_tasks = [
    {
      id: 'nt-001',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-id',
      task: 'Administer IV Iron Sucrose & Prenatal Hydration Check',
      ward: 'Wing B - Suite 102',
      priority: 'high',
      status: 'pending',
      scheduled_at: new Date(now.getTime() + 2 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    },
    {
      id: 'nt-002',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-id',
      task: 'Morning Vital Signs & Glycemic Monitoring',
      ward: 'Wing B - Suite 102',
      priority: 'normal',
      status: 'done',
      scheduled_at: new Date(now.getTime() - 4 * 3600000).toISOString(),
      completed_at: new Date(now.getTime() - 3 * 3600000).toISOString(),
      created_at: yesterday.toISOString()
    },
    {
      id: 'nt-003',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-8',
      task: 'Continuous Cardiac Telemetry & SpO2 Titration (ICU Bed 4)',
      ward: 'Cardiac ICU - Bed 04',
      priority: 'critical',
      status: 'pending',
      scheduled_at: new Date(now.getTime() + 1 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    },
    {
      id: 'nt-004',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-2',
      task: 'Post-operative Cardiac Site Dressing & BP Check',
      ward: 'Wing A - Room 204',
      priority: 'normal',
      status: 'pending',
      scheduled_at: new Date(now.getTime() + 3 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    },
    {
      id: 'nt-005',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-4',
      task: 'Pre-Lunch Capillary Blood Glucose & Insulin Counseling',
      ward: 'Wing B - Room 108',
      priority: 'high',
      status: 'pending',
      scheduled_at: new Date(now.getTime() + 4 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    },
    {
      id: 'nt-006',
      nurse_id: 'mock-nurse-id',
      patient_id: 'mock-patient-3',
      task: 'Obstetric Fetal Heart Auscultation & Blood Pressure Check',
      ward: 'Maternity Wing - Room 305',
      priority: 'high',
      status: 'done',
      scheduled_at: new Date(now.getTime() - 5 * 3600000).toISOString(),
      completed_at: new Date(now.getTime() - 4 * 3600000).toISOString(),
      created_at: yesterday.toISOString()
    },
    {
      id: 'nt-007',
      nurse_id: 'mock-nurse-2',
      patient_id: 'mock-patient-6',
      task: 'Post-ACL Cold Compression Therapy & Knee Brace Inspection',
      ward: 'Orthopedics Wing C - Room 302',
      priority: 'normal',
      status: 'pending',
      scheduled_at: new Date(now.getTime() + 2 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    },
    {
      id: 'nt-008',
      nurse_id: 'mock-nurse-3',
      patient_id: 'mock-patient-5',
      task: 'Prenatal Glucose Tolerance Blood Draw & Vitals',
      ward: 'Maternity Wing - Room 310',
      priority: 'normal',
      status: 'in-progress',
      scheduled_at: new Date(now.getTime() + 1 * 3600000).toISOString(),
      completed_at: null,
      created_at: now.toISOString()
    }
  ];

  // 9. NURSE ATTENDANCE (for all 4 nurses)
  const nurse_attendance = {
    'mock-nurse-id': {
      status: 'On Duty',
      shift_start: '08:00 AM',
      shift_end: '04:00 PM',
      hours_logged_this_week: 36,
      upcoming_shifts: [
        { date: 'Tomorrow', time: '08:00 AM - 04:00 PM', ward: 'Wing B - Clinical Care' },
        { date: 'Friday', time: '08:00 AM - 04:00 PM', ward: 'Wing B - Clinical Care' },
        { date: 'Monday', time: '08:00 AM - 04:00 PM', ward: 'Cardiac ICU Step-Down' }
      ],
      weekly_chart: [
        { day: 'Mon', hours: 8 },
        { day: 'Tue', hours: 8 },
        { day: 'Wed', hours: 8 },
        { day: 'Thu', hours: 8 },
        { day: 'Fri', hours: 4 },
        { day: 'Sat', hours: 0 },
        { day: 'Sun', hours: 0 }
      ]
    },
    'mock-nurse-2': {
      status: 'On Duty',
      shift_start: '02:00 PM',
      shift_end: '10:00 PM',
      hours_logged_this_week: 32,
      upcoming_shifts: [
        { date: 'Tomorrow', time: '02:00 PM - 10:00 PM', ward: 'Orthopedics Wing C' },
        { date: 'Saturday', time: '08:00 AM - 04:00 PM', ward: 'Emergency Trauma' }
      ],
      weekly_chart: [
        { day: 'Mon', hours: 8 },
        { day: 'Tue', hours: 8 },
        { day: 'Wed', hours: 8 },
        { day: 'Thu', hours: 8 },
        { day: 'Fri', hours: 0 },
        { day: 'Sat', hours: 0 },
        { day: 'Sun', hours: 0 }
      ]
    },
    'mock-nurse-3': {
      status: 'On Duty',
      shift_start: '08:00 AM',
      shift_end: '04:00 PM',
      hours_logged_this_week: 40,
      upcoming_shifts: [
        { date: 'Tomorrow', time: '08:00 AM - 04:00 PM', ward: 'Maternity Wing - Floor 3' }
      ],
      weekly_chart: [
        { day: 'Mon', hours: 8 },
        { day: 'Tue', hours: 8 },
        { day: 'Wed', hours: 8 },
        { day: 'Thu', hours: 8 },
        { day: 'Fri', hours: 8 },
        { day: 'Sat', hours: 0 },
        { day: 'Sun', hours: 0 }
      ]
    },
    'mock-nurse-4': {
      status: 'Off Duty',
      shift_start: '10:00 PM',
      shift_end: '06:00 AM',
      hours_logged_this_week: 32,
      upcoming_shifts: [
        { date: 'Tonight', time: '10:00 PM - 06:00 AM', ward: 'Cardiac ICU' }
      ],
      weekly_chart: [
        { day: 'Mon', hours: 8 },
        { day: 'Tue', hours: 8 },
        { day: 'Wed', hours: 8 },
        { day: 'Thu', hours: 8 },
        { day: 'Fri', hours: 0 },
        { day: 'Sat', hours: 0 },
        { day: 'Sun', hours: 0 }
      ]
    }
  };

  // 10. VITALS (14 readings across 5 patients)
  const vitals = [
    // Alex Patient
    {
      id: 'vit-001',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 120,
      bp_diastolic: 80,
      pulse: 72,
      temperature: 98.6,
      spo2: 99,
      weight: 68.2,
      height: 168,
      notes: 'Optimal hemodynamics, patient relaxed, clear lung sounds.',
      recorded_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    },
    {
      id: 'vit-002',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 122,
      bp_diastolic: 82,
      pulse: 74,
      temperature: 98.4,
      spo2: 98,
      weight: 68.0,
      height: 168,
      notes: 'Stable post-breakfast reading.',
      recorded_at: new Date(now.getTime() - 26 * 3600000).toISOString()
    },
    {
      id: 'vit-003',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-3',
      bp_systolic: 118,
      bp_diastolic: 78,
      pulse: 70,
      temperature: 98.6,
      spo2: 99,
      weight: 67.8,
      height: 168,
      notes: 'Resting morning vitals, normal sinus rhythm.',
      recorded_at: new Date(now.getTime() - 50 * 3600000).toISOString()
    },
    {
      id: 'vit-004',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 124,
      bp_diastolic: 84,
      pulse: 76,
      temperature: 98.8,
      spo2: 98,
      weight: 68.1,
      height: 168,
      notes: 'Mild exertion after clinic stair climb.',
      recorded_at: new Date(now.getTime() - 74 * 3600000).toISOString()
    },
    // John Doe
    {
      id: 'vit-005',
      patient_id: 'mock-patient-2',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 128,
      bp_diastolic: 82,
      pulse: 68,
      temperature: 98.5,
      spo2: 98,
      weight: 79.4,
      height: 176,
      notes: 'Well-controlled BP on Ramipril 5mg.',
      recorded_at: new Date(now.getTime() - 5 * 3600000).toISOString()
    },
    {
      id: 'vit-006',
      patient_id: 'mock-patient-2',
      nurse_id: 'mock-nurse-2',
      bp_systolic: 132,
      bp_diastolic: 84,
      pulse: 71,
      temperature: 98.6,
      spo2: 97,
      weight: 79.6,
      height: 176,
      notes: 'Post-echocardiogram routine check.',
      recorded_at: new Date(now.getTime() - 48 * 3600000).toISOString()
    },
    // Priya Sharma
    {
      id: 'vit-007',
      patient_id: 'mock-patient-3',
      nurse_id: 'mock-nurse-3',
      bp_systolic: 112,
      bp_diastolic: 74,
      pulse: 76,
      temperature: 98.4,
      spo2: 99,
      weight: 59.5,
      height: 163,
      notes: 'Normal obstetric clinic check.',
      recorded_at: new Date(now.getTime() - 4 * 3600000).toISOString()
    },
    // Ravi Kumar
    {
      id: 'vit-008',
      patient_id: 'mock-patient-4',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 136,
      bp_diastolic: 86,
      pulse: 78,
      temperature: 98.7,
      spo2: 97,
      weight: 84.2,
      height: 172,
      notes: 'Fasting sugar 112 mg/dL. Mildly elevated systolic BP.',
      recorded_at: new Date(now.getTime() - 3 * 3600000).toISOString()
    },
    {
      id: 'vit-009',
      patient_id: 'mock-patient-4',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 140,
      bp_diastolic: 88,
      pulse: 80,
      temperature: 98.6,
      spo2: 97,
      weight: 84.5,
      height: 172,
      notes: 'Advised sodium reduction and hydration.',
      recorded_at: new Date(now.getTime() - 72 * 3600000).toISOString()
    },
    // Vikram Reddy (Critical cardiac patient)
    {
      id: 'vit-010',
      patient_id: 'mock-patient-8',
      nurse_id: 'mock-nurse-4',
      bp_systolic: 146,
      bp_diastolic: 92,
      pulse: 94,
      temperature: 98.9,
      spo2: 94,
      weight: 76.0,
      height: 170,
      notes: 'On 2L/min nasal cannula oxygen. Telemetry closely monitored.',
      recorded_at: new Date(now.getTime() - 1 * 3600000).toISOString()
    },
    {
      id: 'vit-011',
      patient_id: 'mock-patient-8',
      nurse_id: 'mock-nurse-id',
      bp_systolic: 152,
      bp_diastolic: 95,
      pulse: 102,
      temperature: 99.1,
      spo2: 93,
      weight: 76.2,
      height: 170,
      notes: 'Administered Bisoprolol 2.5mg per Dr. Smith order; heart rate trending down.',
      recorded_at: new Date(now.getTime() - 8 * 3600000).toISOString()
    }
  ];

  // 11. NOTIFICATIONS (across all 6 roles)
  const notifications = [
    {
      id: 'notif-001',
      user_id: 'mock-patient-id',
      title: 'Appointment Confirmed',
      message: 'Your cardiovascular consultation with Dr. John Smith is scheduled for today at 11:00 AM.',
      type: 'success',
      read: false,
      created_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    },
    {
      id: 'notif-002',
      user_id: 'mock-patient-id',
      title: 'Medical Report Available',
      message: 'Your Complete Hemogram (CBC with ESR) lab results have been reviewed and uploaded.',
      type: 'info',
      read: false,
      created_at: new Date(now.getTime() - 12 * 3600000).toISOString()
    },
    {
      id: 'notif-003',
      user_id: 'mock-patient-id',
      title: 'Ambulance Unit Dispatched',
      message: 'Medic-04 ALS unit is en route to your address. Live ETA: 5 mins.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 14 * 60000).toISOString()
    },
    {
      id: 'notif-004',
      user_id: 'mock-patient-id',
      title: 'Family Care Link Request',
      message: 'David Patient (Spouse) requested permission to view your health updates.',
      type: 'info',
      metadata: { link_id: 'flink-004', type: 'family_link_request' },
      read: false,
      created_at: new Date(now.getTime() - 6 * 3600000).toISOString()
    },
    {
      id: 'notif-005',
      user_id: 'mock-patient-id',
      title: 'Prescription Ready',
      message: 'Dr. Lisa Wong issued your Gestational Prenatal Wellness prescription.',
      type: 'info',
      read: true,
      created_at: new Date(now.getTime() - 48 * 3600000).toISOString()
    },
    {
      id: 'notif-006',
      user_id: 'mock-doctor-id',
      title: 'Today’s Cardiology Schedule Ready',
      message: 'You have 3 appointments today including Alex Patient (11:00 AM) and Vikram Reddy (2:30 PM).',
      type: 'info',
      read: false,
      created_at: new Date(now.getTime() - 3 * 3600000).toISOString()
    },
    {
      id: 'notif-007',
      user_id: 'mock-doctor-id',
      title: 'Holter Report Ready for Review',
      message: 'Vikram Reddy’s 24-hour Holter telemetry summary has been uploaded.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 5 * 3600000).toISOString()
    },
    {
      id: 'notif-008',
      user_id: 'mock-nurse-id',
      title: 'New Nurse Booking Requests',
      message: '2 patients have submitted pending nursing care requests for your review.',
      type: 'info',
      read: false,
      created_at: new Date(now.getTime() - 1 * 3600000).toISOString()
    },
    {
      id: 'notif-009',
      user_id: 'mock-nurse-id',
      title: 'Critical ICU Monitoring Assigned',
      message: 'Vikram Reddy (Cardiac ICU Bed 04) requires hourly SpO2 & telemetry logging.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    },
    {
      id: 'notif-010',
      user_id: 'mock-driver-id',
      title: 'New P1 Cardiac Emergency Nearby',
      message: 'Unassigned P1 ALS request at 77 Boat Club Road, RA Puram. 2 pending dispatches waiting.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 6 * 60000).toISOString()
    },
    {
      id: 'notif-011',
      user_id: 'mock-family-id',
      title: 'Alex Patient — SOS Dispatched',
      message: 'Medic-04 ALS ambulance is currently en route to 42 Serenity Boulevard.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 14 * 60000).toISOString()
    },
    {
      id: 'notif-012',
      user_id: 'mock-family-id',
      title: 'New Prescription for John Doe',
      message: 'Dr. John Smith updated John Doe’s cardiac maintenance prescription.',
      type: 'info',
      read: false,
      created_at: new Date(now.getTime() - 24 * 3600000).toISOString()
    },
    {
      id: 'notif-013',
      user_id: 'mock-admin-id',
      title: '3 Pending Patient Complaints',
      message: 'New feedback items require administrative review and resolution.',
      type: 'warning',
      read: false,
      created_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    }
  ];

  // 12. PREGNANCY & MATERNITY MODULE
  const pregnancy_registrations = {
    'mock-patient-id': {
      id: 'mock-patient-id',
      blood_group: 'O+',
      previous_pregnancies: 0,
      allergies: 'None known',
      medical_conditions: 'Mild gestational reflux',
      emergency_contact_name: 'Sarah Family',
      emergency_contact_phone: '+91 98765 43211',
      husband_name: 'David Patient',
      husband_phone: '+91 98765 43230',
      insurance_provider: 'Star Health MedShield Serenity',
      insurance_policy_no: 'SH-MED-883921',
      edd: eddDate,
      last_period_date: lmpDate,
      assigned_doctor_id: 'mock-doctor-4',
      risk_level: 'Low',
      created_at: lastMonth.toISOString(),
      updated_at: yesterday.toISOString()
    },
    'mock-patient-5': {
      id: 'mock-patient-5',
      blood_group: 'O-',
      previous_pregnancies: 1,
      allergies: 'Penicillin',
      medical_conditions: 'Rh-negative monitoring (Anti-D scheduled)',
      emergency_contact_name: 'Suresh Iyer',
      emergency_contact_phone: '+91 98765 43299',
      husband_name: 'Suresh Iyer',
      husband_phone: '+91 98765 43299',
      insurance_provider: 'HDFC Ergo Optima Secure',
      insurance_policy_no: 'HE-MAT-441082',
      edd: eddDate2,
      last_period_date: lmpDate2,
      assigned_doctor_id: 'mock-doctor-4',
      risk_level: 'Medium',
      created_at: lastMonth.toISOString(),
      updated_at: yesterday.toISOString()
    }
  };

  const pregnancy_logs = {
    'mock-patient-id': [
      {
        id: 'plog-001',
        patient_id: 'mock-patient-id',
        week_no: 16,
        symptoms: ['Increased appetite', 'Improved energy'],
        weight: 60.4,
        bp_systolic: 114,
        bp_diastolic: 74,
        sugar_level: 90,
        mood: 'Peaceful & optimistic',
        notes: 'First trimester nausea fully resolved. Started prenatal yoga twice weekly.',
        baby_kick_count: 2,
        recorded_at: new Date(now.getTime() - 12 * 7 * 86400000).toISOString()
      },
      {
        id: 'plog-002',
        patient_id: 'mock-patient-id',
        week_no: 20,
        symptoms: ['Mild morning nausea', 'Craving sour foods'],
        weight: 62.0,
        bp_systolic: 116,
        bp_diastolic: 76,
        sugar_level: 92,
        mood: 'Excited & energetic',
        notes: 'Anomaly scan completed. Fetal movements started feeling like light flutters.',
        baby_kick_count: 6,
        recorded_at: new Date(now.getTime() - 8 * 7 * 86400000).toISOString()
      },
      {
        id: 'plog-003',
        patient_id: 'mock-patient-id',
        week_no: 24,
        symptoms: ['Mild lower backache', 'Good appetite'],
        weight: 64.5,
        bp_systolic: 118,
        bp_diastolic: 78,
        sugar_level: 94,
        mood: 'Happy & serene',
        notes: '24-week scan confirmed normal growth percentile. Fetal movements prominent.',
        baby_kick_count: 10,
        recorded_at: new Date(now.getTime() - 4 * 7 * 86400000).toISOString()
      },
      {
        id: 'plog-004',
        patient_id: 'mock-patient-id',
        week_no: 26,
        symptoms: ['Slight evening ankle swelling'],
        weight: 66.0,
        bp_systolic: 120,
        bp_diastolic: 78,
        sugar_level: 96,
        mood: 'Calm and rested',
        notes: 'Elevated feet in evenings; swelling resolved quickly.',
        baby_kick_count: 12,
        recorded_at: new Date(now.getTime() - 2 * 7 * 86400000).toISOString()
      },
      {
        id: 'plog-005',
        patient_id: 'mock-patient-id',
        week_no: 28,
        symptoms: ['Frequent urination', 'Active fetal hiccups'],
        weight: 67.2,
        bp_systolic: 120,
        bp_diastolic: 80,
        sugar_level: 95,
        mood: 'Loving every moment',
        notes: 'Entering Trimester 3! Baby responded to music and gentle belly taps.',
        baby_kick_count: 16,
        recorded_at: yesterday.toISOString()
      }
    ],
    'mock-patient-5': [
      {
        id: 'plog-006',
        patient_id: 'mock-patient-5',
        week_no: 22,
        symptoms: ['Mild fatigue', 'Leg cramps at night'],
        weight: 61.8,
        bp_systolic: 118,
        bp_diastolic: 76,
        sugar_level: 98,
        mood: 'Hopeful',
        notes: 'Magnesium-rich diet helping reduce calf cramps.',
        baby_kick_count: 9,
        recorded_at: yesterday.toISOString()
      }
    ]
  };

  const pregnancy_reminders = {
    'mock-patient-id': [
      {
        id: 'prem-001',
        patient_id: 'mock-patient-id',
        medicine_name: 'Prenatal Multivitamin with DHA',
        dosage: '1 Capsule',
        frequency: 'Daily (Morning)',
        time: '09:00 AM',
        notifications_enabled: true,
        completed_dates: [yesterday.toISOString().split('T')[0]],
        created_at: lastMonth.toISOString()
      },
      {
        id: 'prem-002',
        patient_id: 'mock-patient-id',
        medicine_name: 'Calcium Citrate + Vitamin D3',
        dosage: '500mg Tablet',
        frequency: 'Twice Daily (Lunch & Dinner)',
        time: '02:00 PM',
        notifications_enabled: true,
        completed_dates: [yesterday.toISOString().split('T')[0]],
        created_at: lastMonth.toISOString()
      },
      {
        id: 'prem-003',
        patient_id: 'mock-patient-id',
        medicine_name: 'Elemental Iron Supplement',
        dosage: '100mg Tablet',
        frequency: 'Daily (Evening with Citrus)',
        time: '08:00 PM',
        notifications_enabled: true,
        completed_dates: [],
        created_at: lastMonth.toISOString()
      },
      {
        id: 'prem-004',
        patient_id: 'mock-patient-id',
        medicine_name: 'Folic Acid',
        dosage: '5mg Tablet',
        frequency: 'Daily (Morning)',
        time: '08:30 AM',
        notifications_enabled: true,
        completed_dates: [yesterday.toISOString().split('T')[0]],
        created_at: lastMonth.toISOString()
      }
    ]
  };

  const pregnancy_room_bookings = {
    'mock-patient-id': [
      {
        id: 'proom-001',
        patient_id: 'mock-patient-id',
        room_type: 'Deluxe Serenity Suite',
        booking_date: roomDate,
        status: 'confirmed',
        created_at: lastWeek.toISOString()
      }
    ]
  };

  // 13. FAMILY LINKS (4 links: 2 active + 1 pending for Sarah Family; 1 pending request for Alex Patient!)
  const family_links = [
    {
      id: 'flink-001',
      family_id: 'mock-family-id',
      patient_id: 'mock-patient-id',
      relationship: 'Sister / Primary Caregiver',
      access_level: 'Full Care',
      status: 'active',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'flink-002',
      family_id: 'mock-family-id',
      patient_id: 'mock-patient-2',
      relationship: 'Father',
      access_level: 'Health Monitoring',
      status: 'active',
      created_at: lastMonth.toISOString()
    },
    {
      id: 'flink-003',
      family_id: 'mock-family-id',
      patient_id: 'mock-patient-3',
      relationship: 'Cousin',
      access_level: 'Standard',
      status: 'pending',
      created_at: yesterday.toISOString()
    },
    {
      id: 'flink-004',
      family_id: 'mock-family-2',
      patient_id: 'mock-patient-id',
      relationship: 'Spouse',
      access_level: 'Full Care',
      status: 'pending',
      created_at: new Date(now.getTime() - 6 * 3600000).toISOString()
    }
  ];

  // 14. NURSE HOME/HOSPITAL BOOKING REQUESTS (5 requests across accepted, pending, completed)
  const nurse_requests = [
    {
      id: 'nreq-001',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-id',
      service_type: 'General Care',
      reason: 'Prenatal vitals monitoring & home wellness guidance',
      preferred_date: offsetDate(2).toISOString().split('T')[0],
      preferred_time: '10:00 AM',
      notes: 'Ground floor residence with parking available.',
      status: 'accepted',
      created_at: lastWeek.toISOString()
    },
    {
      id: 'nreq-002',
      patient_id: 'mock-patient-id',
      nurse_id: 'mock-nurse-3',
      service_type: 'Blood Pressure Monitoring',
      reason: 'Evening blood pressure & fetal Doppler check',
      preferred_date: offsetDate(5).toISOString().split('T')[0],
      preferred_time: '06:00 PM',
      notes: 'Please call upon arrival at main gate.',
      status: 'pending',
      created_at: yesterday.toISOString()
    },
    {
      id: 'nreq-003',
      patient_id: 'mock-patient-4',
      nurse_id: 'mock-nurse-id',
      service_type: 'Diabetes Care',
      reason: 'Home fasting blood glucose profiling and insulin pen training',
      preferred_date: offsetDate(1).toISOString().split('T')[0],
      preferred_time: '08:30 AM',
      notes: 'Patient is fasting until 9:00 AM.',
      status: 'pending',
      created_at: new Date(now.getTime() - 3 * 3600000).toISOString()
    },
    {
      id: 'nreq-004',
      patient_id: 'mock-patient-6',
      nurse_id: 'mock-nurse-id',
      service_type: 'Wound Dressing',
      reason: 'Sterile dressing change for arthroscopic knee incisions',
      preferred_date: offsetDate(1).toISOString().split('T')[0],
      preferred_time: '03:00 PM',
      notes: 'Sterile dressing pack already kept at home.',
      status: 'pending',
      created_at: new Date(now.getTime() - 2 * 3600000).toISOString()
    },
    {
      id: 'nreq-005',
      patient_id: 'mock-patient-2',
      nurse_id: 'mock-nurse-id',
      service_type: 'Medication Administration',
      reason: 'Post-discharge cardiac medication reconciliation & vitals',
      preferred_date: offsetDate(-4).toISOString().split('T')[0],
      preferred_time: '11:00 AM',
      notes: 'Completed smoothly.',
      status: 'completed',
      created_at: lastWeek.toISOString()
    }
  ];

  // 15. COMPLAINTS & FEEDBACK (Matching AdminComplaints.jsx schema: message, patient_id, target_id, target_role, resolution_notes)
  const complaints = [
    {
      id: 'comp-001',
      patient_id: 'mock-patient-4',
      user_id: 'mock-patient-4',
      target_id: 'mock-nurse-2',
      target_role: 'Nurse',
      subject: 'Delayed evening vitals round in Wing B',
      category: 'Clinical Care',
      message: 'My scheduled 6:00 PM blood glucose check in Wing B was delayed by 45 minutes without prior notice.',
      description: 'My scheduled 6:00 PM blood glucose check in Wing B was delayed by 45 minutes without prior notice.',
      status: 'pending',
      resolution_notes: '',
      admin_notes: '',
      created_at: new Date(now.getTime() - 5 * 3600000).toISOString(),
      updated_at: new Date(now.getTime() - 5 * 3600000).toISOString()
    },
    {
      id: 'comp-002',
      patient_id: 'mock-patient-6',
      user_id: 'mock-patient-6',
      target_id: 'mock-driver-2',
      target_role: 'Ambulance Driver',
      subject: 'Wheelchair ramp lock stiffness during transfer',
      category: 'Ambulance Fleet',
      message: 'The wheelchair ramp latch on the PTV transfer vehicle took extra time to lock securely during discharge pickup.',
      description: 'The wheelchair ramp latch on the PTV transfer vehicle took extra time to lock securely during discharge pickup.',
      status: 'pending',
      resolution_notes: '',
      admin_notes: '',
      created_at: yesterday.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'comp-003',
      patient_id: 'mock-patient-7',
      user_id: 'mock-patient-7',
      target_id: 'mock-doctor-8',
      target_role: 'Doctor',
      subject: 'Video consultation audio drop during call',
      category: 'Telemedicine',
      message: 'Experienced brief audio lag during the last 5 minutes of my virtual dermatology appointment.',
      description: 'Experienced brief audio lag during the last 5 minutes of my virtual dermatology appointment.',
      status: 'pending',
      resolution_notes: '',
      admin_notes: '',
      created_at: offsetDate(-2, 16, 0).toISOString(),
      updated_at: offsetDate(-2, 16, 0).toISOString()
    },
    {
      id: 'comp-004',
      patient_id: 'mock-patient-id',
      user_id: 'mock-patient-id',
      target_id: 'mock-admin-id',
      target_role: 'Billing & Insurance',
      subject: 'Digital insurance claim pre-authorization status',
      category: 'Billing & Insurance',
      message: 'Submitted pre-authorization documents for maternity suite stay. Kindly confirm receipt and approval ID.',
      description: 'Submitted pre-authorization documents for maternity suite stay. Kindly confirm receipt and approval ID.',
      status: 'resolved',
      resolution_notes: 'Claim pre-authorization approved with Star Health ID #SH-MED-883921 and synced to patient profile.',
      admin_notes: 'Claim pre-authorization approved with Star Health ID #SH-MED-883921.',
      created_at: lastWeek.toISOString(),
      updated_at: yesterday.toISOString()
    },
    {
      id: 'comp-005',
      patient_id: 'mock-patient-2',
      user_id: 'mock-patient-2',
      target_id: 'mock-nurse-id',
      target_role: 'Facilities',
      subject: 'Elevator maintenance in Wing B',
      category: 'Facilities',
      message: 'Elevator 2 was undergoing service during peak morning visiting hours causing minor wait times.',
      description: 'Elevator 2 was undergoing service during peak morning visiting hours causing minor wait times.',
      status: 'resolved',
      resolution_notes: 'Preventive service completed ahead of schedule. Both Wing B elevators are now fully operational.',
      admin_notes: 'Preventive service completed. Both elevators operational.',
      created_at: lastMonth.toISOString(),
      updated_at: lastWeek.toISOString()
    }
  ];

  // 16. BILINGUAL MEDIVERSE MEDICINES CATALOG (19 medicines covering ALL 14 categories!)
  const catalog_medicines = [
    {
      id: 1, _id: 1,
      name: 'Paracetamol', nameTa: 'பாரசிடமால்',
      genericName: 'Paracetamol 500mg', genericNameTa: 'பாரசிடமால் 500mg',
      manufacturer: 'GSK Consumer Healthcare', manufacturerTa: 'ஜிஎஸ்கே நுகர்வோர் சுகாதாரப் பாதுகாப்பு',
      type: 'Tablet', form: 'Tablet', category: 'Fever', price: 25.00, isDangerous: false, stock: 540, image: '',
      shortDescriptionEn: 'Trusted first-line antipyretic & mild analgesic for fever and headaches.',
      shortDescriptionTa: 'காய்ச்சல் மற்றும் தலைவலிக்கு நம்பகமான முதல் நிலை மருந்து.',
      usage: 'Reduces fever and relieves mild to moderate pain (headache, body ache, toothache).',
      usageTa: 'காய்ச்சலைக் குறைத்து லேசான முதல் மிதமான வலியைத் தணிக்கிறது.',
      detailsEn: {
        usage: 'Used for reducing fever and treating mild to moderate pain (headache, muscle ache, backache, toothache, cold).',
        dosage: 'Adults: 1-2 tablets (500mg-1000mg) every 4-6 hours as needed. Max 4000mg/24h.',
        sideEffects: 'Generally safe; rare skin rash or nausea. Liver toxicity risk on overdose.',
        warnings: 'Do not combine with other Paracetamol-containing products. Avoid alcohol.',
        ageLimit: 'Adult dose for ages 12+. Pediatric drops/syrup for children under 12.',
        pregnancySafety: 'Considered safe across all trimesters at the lowest effective dose.',
        storageInstructions: 'Store below 30°C in a dry place away from children.',
        expiryAwareness: 'Check blister pack expiry date; discard discolored tablets.',
        foodRelation: 'Take after food to minimize stomach upset.',
        howItWorks: 'Inhibits prostaglandin synthesis in the central nervous system to lower fever and block pain.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'காய்ச்சலைக் குறைக்கவும் மற்றும் லேசான வலியை (தலைவலி, தசை வலி, பல்வலி, சளி) தணிக்கவும் பயன்படுகிறது.',
        dosage: 'பெரியவர்கள்: தேவைக்கேற்ப 4-6 மணி நேரத்திற்கு ஒருமுறை 1-2 மாத்திரைகள். தினசரி அதிகபட்சம் 4000mg.',
        sideEffects: 'பொதுவாக பாதுகாப்பானது; அரிதாக தோல் தடிப்பு அல்லது குமட்டல் ஏற்படலாம்.',
        warnings: 'பாரசிடமால் கொண்ட பிற மருந்துகளுடன் சேர்த்து எடுக்க வேண்டாம். மதுவைத் தவிர்க்கவும்.',
        ageLimit: '12 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு பெரியவர்கள் அளவு.',
        pregnancySafety: 'மருத்துவர் ஆலோசனையுடன் கர்ப்ப காலத்தில் பாதுகாப்பானது.',
        storageInstructions: '30°C-க்கு கீழ் உலர்ந்த இடத்தில் சேமிக்கவும்.',
        expiryAwareness: 'எப்போதும் காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவு உண்ட பின் உட்கொள்ளவும்.',
        howItWorks: 'மத்திய நரம்பு மண்டலத்தில் வலி சமிக்ஞைகள் மற்றும் காய்ச்சலைத் தூண்டும் வேதிப்பொருட்களைத் தடுக்கிறது.',
        bodyImpact: 'brain'
      }
    },
    {
      id: 2, _id: 2,
      name: 'Dolo 650', nameTa: 'டோலோ 650',
      genericName: 'Paracetamol 650mg', genericNameTa: 'பாரசிடமால் 650mg',
      manufacturer: 'Micro Labs Limited', manufacturerTa: 'மைக்ரோ லேப்ஸ் லிமிடெட்',
      type: 'Tablet', form: 'Tablet', category: 'Fever', price: 34.00, isDangerous: false, stock: 680, image: '',
      shortDescriptionEn: 'Higher-strength 650mg paracetamol for high fever and viral body pain.',
      shortDescriptionTa: 'அதிக காய்ச்சல் மற்றும் உடல் வலிக்கு 650mg பாரசிடமால் மாத்திரை.',
      usage: 'Prescribed widely for high fever, viral fever, joint pain, and headaches.',
      usageTa: 'அதிக காய்ச்சல், வைரஸ் காய்ச்சல், மூட்டு வலி மற்றும் தலைவலிக்கு பயன்படுகிறது.',
      detailsEn: {
        usage: 'Prescribed widely for high fever, dengue/viral fever, joint pain, and severe headaches.',
        dosage: '1 tablet (650mg) every 6 hours. Maximum 4 tablets in 24 hours.',
        sideEffects: 'Mild dizziness or skin irritation in rare cases; heavy use affects liver enzymes.',
        warnings: 'Maintain at least 4-6 hours gap between doses. Avoid on an empty stomach.',
        ageLimit: 'Recommended for adults and adolescents 12+ years.',
        pregnancySafety: 'Safe under medical guidance; avoid excessive dosage in third trimester.',
        storageInstructions: 'Keep in a cool, dry cabinet protected from moisture.',
        expiryAwareness: 'Check EXP date printed on foil; do not use damaged strips.',
        foodRelation: 'Best taken after meals with a full glass of water.',
        howItWorks: 'Resets the hypothalamic heat-regulating center and dampens pain signaling.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'அதிக காய்ச்சல், வைரஸ் காய்ச்சல், மூட்டு வலி மற்றும் கடுமையான தலைவலிக்கு பரிந்துரைக்கப்படுகிறது.',
        dosage: 'ஒவ்வொரு 6 மணி நேரத்திற்கும் 1 மாத்திரை. ஒரு நாளில் 4 மாத்திரைகளுக்கு மேல் எடுக்க வேண்டாம்.',
        sideEffects: 'அரிதாக தலைச்சுற்றல் அல்லது தோல் எரிச்சல் ஏற்படலாம்.',
        warnings: '4-6 மணி நேர இடைவெளி அவசியம். வெறும் வயிற்றில் எடுப்பதைத் தவிர்க்கவும்.',
        ageLimit: '12 வயதுக்கு மேற்பட்டவர்களுக்கு பரிந்துரைக்கப்படுகிறது.',
        pregnancySafety: 'மருத்துவ வழிகாட்டுதலின் கீழ் பாதுகாப்பானது.',
        storageInstructions: 'ஈரப்பதம் இல்லாத உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'அட்டையில் உள்ள காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவு உண்ட பின் தண்ணீருடன் உட்கொள்ளவும்.',
        howItWorks: 'மூளையில் புரோஸ்டாக்லாண்டின் உற்பத்தியைத் தடுத்து காய்ச்சலைக் குறைக்கிறது.',
        bodyImpact: 'brain'
      }
    },
    {
      id: 3, _id: 3,
      name: 'Crocin', nameTa: 'குரோசின் அட்வான்ஸ்',
      genericName: 'Paracetamol 500mg (Optizorb)', genericNameTa: 'பாரசிடமால் 500mg (ஆப்டிசார்ப்)',
      manufacturer: 'Haleon / GSK', manufacturerTa: 'ஹேலியோன் / ஜிஎஸ்கே',
      type: 'Tablet', form: 'Tablet', category: 'Fever', price: 28.00, isDangerous: false, stock: 410, image: '',
      shortDescriptionEn: 'Fast-release paracetamol formulation acting in as little as 5 minutes.',
      shortDescriptionTa: 'விரைவாக செயல்படும் காய்ச்சல் மற்றும் தலைவலி நிவாரணி.',
      usage: 'Rapid relief from fever, migraine headaches, and post-vaccination soreness.',
      usageTa: 'காய்ச்சல், தலைவலி மற்றும் தடுப்பூசிக்குப் பிந்தைய வலிக்கு விரைவான நிவாரணம்.',
      detailsEn: {
        usage: 'Rapid relief from fever, tension headaches, sore throat pain, and body aches.',
        dosage: '1 tablet every 4-6 hours as needed; max 4g daily.',
        sideEffects: 'Well tolerated; rare allergic skin reaction.',
        warnings: 'Do not double dose with cold/flu multi-symptom pills containing acetaminophen.',
        ageLimit: 'Ages 12 and above.',
        pregnancySafety: 'Safe when clinically needed under physician advice.',
        storageInstructions: 'Store below 25°C in original blister pack.',
        expiryAwareness: 'Verify expiry before every use.',
        foodRelation: 'Take with water after a light snack or meal.',
        howItWorks: 'Rapid-disintegration matrix accelerates gastric absorption for quick fever reduction.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'காய்ச்சல், தலைவலி, தொண்டை வலி மற்றும் உடல் வலியிலிருந்து விரைவான நிவாரணம்.',
        dosage: 'தேவைக்கேற்ப 4-6 மணி நேரத்திற்கு ஒருமுறை 1 மாத்திரை.',
        sideEffects: 'பொதுவாக பாதுகாப்பானது; அரிதாக தோல் ஒவ்வாமை.',
        warnings: 'பிற பாரசிடமால் மருந்துகளுடன் சேர்த்து உட்கொள்ள வேண்டாம்.',
        ageLimit: '12 வயது மற்றும் அதற்கு மேல்.',
        pregnancySafety: 'மருத்துவர் ஆலோசனையுடன் பாதுகாப்பானது.',
        storageInstructions: '25°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'பயன்படுத்தும் முன் காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவுக்குப் பின் தண்ணீருடன் உட்கொள்ளவும்.',
        howItWorks: 'வயிற்றில் விரைவாக கரைந்து காய்ச்சலைத் தணிக்கிறது.',
        bodyImpact: 'brain'
      }
    },
    {
      id: 4, _id: 4,
      name: 'Dolo Cold', nameTa: 'டோலோ கோல்ட்',
      genericName: 'Paracetamol + Phenylephrine + Chlorpheniramine', genericNameTa: 'பாரசிடமால் + ஃபினைல்ஃபிரின் + குளோர்பெனிரமைன்',
      manufacturer: 'Micro Labs Limited', manufacturerTa: 'மைக்ரோ லேப்ஸ் லிமிடெட்',
      type: 'Capsule', form: 'Capsule', category: 'Cold & Cough', price: 42.00, isDangerous: false, stock: 310, image: '',
      shortDescriptionEn: 'Multi-symptom cold, nasal congestion, sinus pressure, and fever relief.',
      shortDescriptionTa: 'சளி, மூக்கடைப்பு, தும்மல் மற்றும் காய்ச்சலுக்கு முழுமையான நிவாரணம்.',
      usage: 'Clears nasal congestion, sneezing, watery eyes, and mild cold fever.',
      usageTa: 'மூக்கடைப்பு, தும்மல், கண் நீர் வடிதல் மற்றும் சளி காய்ச்சலைக் குறைக்கிறது.',
      detailsEn: {
        usage: 'Relieves common cold, nasal congestion, runny nose, sneezing, and associated fever.',
        dosage: '1 tablet twice daily after food for up to 3-5 days.',
        sideEffects: 'Mild drowsiness, dry mouth, or slight restlessness.',
        warnings: 'Avoid driving after taking. Consult doctor if you have uncontrolled high blood pressure.',
        ageLimit: 'Adults and children 12+ years.',
        pregnancySafety: 'Consult obstetrician before use due to decongestant component.',
        storageInstructions: 'Store in a cool, dry place below 30°C.',
        expiryAwareness: 'Check foil strip for batch & expiry.',
        foodRelation: 'Take after meals with warm water.',
        howItWorks: 'Combines an antipyretic, nasal decongestant, and antihistamine to clear airways.',
        bodyImpact: 'respiratory'
      },
      detailsTa: {
        usage: 'சளி, மூக்கடைப்பு, மூக்கு ஒழுகுதல், தும்மல் மற்றும் காய்ச்சலைக் குறைக்கிறது.',
        dosage: 'உணவுக்குப் பின் தினமும் 2 முறை 1 மாத்திரை (3-5 நாட்கள்).',
        sideEffects: 'லேசான தூக்கம், வாய் வறட்சி ஏற்படலாம்.',
        warnings: 'வாகனம் ஓட்டுவதைத் தவிர்க்கவும். உயர் இரத்த அழுத்தம் இருந்தால் மருத்துவரை அணுகவும்.',
        ageLimit: '12 வயதுக்கு மேற்பட்டவர்களுக்கு ஏற்றது.',
        pregnancySafety: 'கர்ப்ப காலத்தில் மருத்துவரிடம் கலந்தாலோசித்த பின் பயன்படுத்தவும்.',
        storageInstructions: '30°C-க்கு கீழ் உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவுக்குப் பின் வெதுவெதுப்பான நீருடன் எடுக்கவும்.',
        howItWorks: 'சுவாசப் பாதை வீக்கத்தைக் குறைத்து மூக்கடைப்பை சரிசெய்கிறது.',
        bodyImpact: 'respiratory'
      }
    },
    {
      id: 5, _id: 5,
      name: 'Ibuprofen', nameTa: 'ஐபுபுரோஃபென்',
      genericName: 'Ibuprofen 400mg', genericNameTa: 'ஐபுபுரோஃபென் 400mg',
      manufacturer: 'Abbott Healthcare', manufacturerTa: 'அபோட் ஹெல்த்கேர்',
      type: 'Tablet', form: 'Tablet', category: 'Pain Relief', price: 24.00, isDangerous: false, stock: 390, image: '',
      shortDescriptionEn: 'Anti-inflammatory NSAID for muscle aches, dental pain, and joint swelling.',
      shortDescriptionTa: 'தசை வலி, பல் வலி மற்றும் மூட்டு வீக்கத்திற்கான அழற்சி எதிர்ப்பு மருந்து.',
      usage: 'Relieves inflammatory pain, arthritis stiffness, dental pain, and sprains.',
      usageTa: 'மூட்டு வலி, பல் வலி, தசை சுளுக்கு மற்றும் வீக்கத்தைக் குறைக்கிறது.',
      detailsEn: {
        usage: 'Non-steroidal anti-inflammatory drug (NSAID) for pain, swelling, dental pain, and joint stiffness.',
        dosage: '1 tablet (400mg) 2-3 times daily after food. Do not exceed 1200mg/day without prescription.',
        sideEffects: 'Heartburn, gastric irritation, nausea, or mild dizziness.',
        warnings: 'Avoid if you have peptic ulcers, severe kidney disease, or aspirin allergy.',
        ageLimit: 'Adult dose for 12+ years; pediatric suspension for younger children.',
        pregnancySafety: 'Avoid during third trimester of pregnancy.',
        storageInstructions: 'Store below 25°C away from light and moisture.',
        expiryAwareness: 'Discard expired tablets to prevent gastric toxicity.',
        foodRelation: 'Must be taken strictly with or immediately after meals.',
        howItWorks: 'Blocks COX-1 and COX-2 enzymes to reduce inflammatory prostaglandin production.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'வலி, வீக்கம், பல் வலி மற்றும் மூட்டு இறுக்கத்தைத் தணிக்கப் பயன்படும் NSAID மருந்து.',
        dosage: 'உணவுக்குப் பின் தினமும் 2-3 முறை 1 மாத்திரை. அதிகபட்சம் 1200mg/நாள்.',
        sideEffects: 'நெஞ்செரிச்சல், வயிற்று உபாதை, குமட்டல் ஏற்படலாம்.',
        warnings: 'வயிற்றுப் புண் அல்லது சிறுநீரக நோய் இருந்தால் தவிர்க்கவும்.',
        ageLimit: '12 வயதுக்கு மேற்பட்டவர்களுக்கு பெரியவர்கள் அளவு.',
        pregnancySafety: 'கர்ப்பத்தின் மூன்றாவது மூன்று மாதங்களில் தவிர்க்கவும்.',
        storageInstructions: '25°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதியான மாத்திரைகளை உட்கொள்ள வேண்டாம்.',
        foodRelation: 'கண்டிப்பாக உணவு உண்ட பின் உட்கொள்ளவும்.',
        howItWorks: 'COX நொதிகளைத் தடுத்து வீக்கம் மற்றும் வலியைக் குறைக்கிறது.',
        bodyImpact: 'brain'
      }
    },
    {
      id: 6, _id: 6,
      name: 'Amoxicillin', nameTa: 'அமாக்ஸிலின்',
      genericName: 'Amoxicillin Trihydrate 500mg', genericNameTa: 'அமாக்ஸிலின் 500mg',
      manufacturer: 'Abbott Healthcare', manufacturerTa: 'அபோட் ஹெல்த்கேர்',
      type: 'Capsule', form: 'Capsule', category: 'Antibiotics', price: 115.00, isDangerous: true, stock: 210, image: '',
      shortDescriptionEn: 'Broad-spectrum penicillin antibiotic for bacterial ear, throat, and chest infections.',
      shortDescriptionTa: 'காது, தொண்டை மற்றும் சுவாச பாக்டீரியா தொற்றுகளுக்கான ஆன்டிபயாடிக்.',
      usage: 'Treats bacterial infections of ears, nose, throat, urinary tract, and respiratory tract.',
      usageTa: 'காது, மூக்கு, தொண்டை மற்றும் சிறுநீர் பாதை பாக்டீரியா தொற்றுகளுக்கு சிகிச்சை.',
      detailsEn: {
        usage: 'Broad-spectrum antibiotic for bacterial infections of ears, throat, chest, skin, and urinary tract.',
        dosage: '1 capsule (500mg) every 8 hours for 5-7 days. Complete the entire prescribed course.',
        sideEffects: 'Diarrhea, mild nausea, skin rash, or oral thrush.',
        warnings: 'Contraindicated in penicillin allergy. Never skip doses to prevent antibiotic resistance.',
        ageLimit: 'Weight-based dosing for children; 500mg adult dose for 12+ years.',
        pregnancySafety: 'Generally safe when prescribed by a doctor during pregnancy.',
        storageInstructions: 'Store below 25°C in a dry container.',
        expiryAwareness: 'Never take expired antibiotics — efficacy drops sharply.',
        foodRelation: 'Take with or right before a meal to minimize stomach upset.',
        howItWorks: 'Inhibits bacterial cell wall peptidoglycan synthesis, eliminating active bacteria.',
        bodyImpact: 'circulatory'
      },
      detailsTa: {
        usage: 'காது, மூக்கு, தொண்டை, சிறுநீர் பாதை மற்றும் தோல் பாக்டீரியா தொற்றுகளுக்கு சிகிச்சையளிக்கிறது.',
        dosage: '5-7 நாட்களுக்கு தினமும் 3 முறை 1 கேப்ஸ்யூல் (500mg). முழு கோர்ஸையும் முடிக்க வேண்டும்.',
        sideEffects: 'வயிற்றுப்போக்கு, குமட்டல், தோல் தடிப்பு ஏற்படலாம்.',
        warnings: 'பென்சிலின் ஒவ்வாமை இருந்தால் எடுக்க வேண்டாம். மருத்துவர் பரிந்துரை அவசியம்.',
        ageLimit: '12+ வயதினருக்கு 500mg; குழந்தைகளுக்கு எடைக்கு ஏற்ப அளவு.',
        pregnancySafety: 'மருத்துவர் பரிந்துரையின் பேரில் பாதுகாப்பானது.',
        storageInstructions: '25°C-க்கு கீழே சேமிக்கவும்.',
        expiryAwareness: 'காலாவதியான ஆன்டிபயாடிக் மருந்துகளை ஒருபோதும் எடுக்க வேண்டாம்.',
        foodRelation: 'உணவுடன் சேர்த்து உட்கொள்ளவும்.',
        howItWorks: 'பாக்டீரியா செல் சுவர் உருவாக்கத்தைத் தடுத்து தொற்றை அழிக்கிறது.',
        bodyImpact: 'circulatory'
      }
    },
    {
      id: 7, _id: 7,
      name: 'Azithromycin', nameTa: 'அசித்ரோமைசின்',
      genericName: 'Azithromycin 500mg', genericNameTa: 'அசித்ரோமைசின் 500mg',
      manufacturer: 'Cipla Ltd', manufacturerTa: 'சிப்லா லிமிடெட்',
      type: 'Tablet', form: 'Tablet', category: 'Antibiotics', price: 135.00, isDangerous: true, stock: 165, image: '',
      shortDescriptionEn: 'Once-daily macrolide antibiotic for bacterial bronchitis, sinusitis, and throat infections.',
      shortDescriptionTa: 'சுவாசக் குழாய் மற்றும் தொண்டை பாக்டீரியா தொற்றுக்கான தினசரி ஒரு வேளை மருந்து.',
      usage: 'Treats bacterial respiratory, throat, ear, and soft tissue infections.',
      usageTa: 'சுவாசம், தொண்டை மற்றும் காது பாக்டீரியா தொற்றுகளுக்கு சிகிச்சை.',
      detailsEn: {
        usage: 'Macrolide antibiotic indicated for bacterial bronchitis, tonsillitis, sinusitis, and atypical pneumonia.',
        dosage: '1 tablet (500mg) once daily for 3 to 5 days strictly as prescribed.',
        sideEffects: 'Abdominal cramps, loose stools, nausea, or mild headache.',
        warnings: 'Rx ONLY. Inform doctor if you have heart rhythm (QT prolongation) or liver conditions.',
        ageLimit: 'Adults and adolescents > 45kg.',
        pregnancySafety: 'Generally considered safe when clearly indicated by physician.',
        storageInstructions: 'Store below 30°C away from humidity.',
        expiryAwareness: 'Check blister strip expiry prior to starting course.',
        foodRelation: 'Take 1 hour before or 2 hours after food; avoid antacids within 2 hours.',
        howItWorks: 'Binds bacterial 50S ribosomal subunit to stop bacterial protein synthesis.',
        bodyImpact: 'respiratory'
      },
      detailsTa: {
        usage: 'மூச்சுக்குழாய் அழற்சி, தொண்டை மற்றும் சைனஸ் பாக்டீரியா தொற்றுகளுக்கு பயன்படுகிறது.',
        dosage: 'மருத்துவர் அறிவுறுத்தலின்படி 3-5 நாட்களுக்கு தினமும் 1 மாத்திரை (500mg).',
        sideEffects: 'வயிற்று வலி, வயிற்றுப்போக்கு, குமட்டல் ஏற்படலாம்.',
        warnings: 'மருத்துவர் சீட்டு அவசியம். இதய துடிப்பு அல்லது கல்லீரல் பிரச்சனை இருந்தால் தெரிவிக்கவும்.',
        ageLimit: 'பெரியவர்கள் மற்றும் 45 கிலோவுக்கு மேற்பட்டவர்களுக்கு.',
        pregnancySafety: 'மருத்துவர் பரிந்துரையின் பேரில் பாதுகாப்பானது.',
        storageInstructions: '30°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவுக்கு 1 மணி முன் அல்லது 2 மணி பின் எடுக்கவும்.',
        howItWorks: 'பாக்டீரியா புரத உற்பத்தியைத் தடுத்து தொற்றைக் கட்டுப்படுத்துகிறது.',
        bodyImpact: 'respiratory'
      }
    },
    {
      id: 8, _id: 8,
      name: 'Cetirizine', nameTa: 'செட்டிரைசின்',
      genericName: 'Cetirizine Hydrochloride 10mg', genericNameTa: 'செட்டிரைசின் ஹைட்ரோகுளோரைடு 10mg',
      manufacturer: 'Cipla Ltd', manufacturerTa: 'சிப்லா லிமிடெட்',
      type: 'Tablet', form: 'Tablet', category: 'Allergy', price: 45.00, isDangerous: false, stock: 340, image: '',
      shortDescriptionEn: '24-hour antihistamine relief for sneezing, hives, itching, and allergic rhinitis.',
      shortDescriptionTa: 'தும்மல், மூக்கு ஒழுகுதல் மற்றும் தோல் அரிப்புக்கு 24 மணி நேர ஒவ்வாமை நிவாரணி.',
      usage: 'Relieves seasonal allergies, sneezing, watery eyes, skin rashes, and hives.',
      usageTa: 'தும்மல், கண் எரிச்சல், தோல் ஒவ்வாமை மற்றும் அரிப்பிலிருந்து நிவாரணம்.',
      detailsEn: {
        usage: 'Provides 24-hour relief from sneezing, runny nose, watery eyes, hives, and allergic skin itching.',
        dosage: '1 tablet (10mg) once daily, preferably at bedtime.',
        sideEffects: 'Mild drowsiness, dry mouth, fatigue, or slight headache.',
        warnings: 'Use caution before driving or operating machinery. Avoid combining with alcohol.',
        ageLimit: 'Adults and children 6+ years.',
        pregnancySafety: 'Relatively safe when clearly needed; consult your OB-GYN.',
        storageInstructions: 'Store in a dry environment below 30°C.',
        expiryAwareness: 'Keep in original blister pack to preserve potency.',
        foodRelation: 'Can be taken with or without food, ideally at night.',
        howItWorks: 'Selectively blocks peripheral H1 histamine receptors to halt allergic cascades.',
        bodyImpact: 'respiratory'
      },
      detailsTa: {
        usage: 'சளி, மூக்கு ஒழுகுதல், தும்மல், கண் எரிச்சல் மற்றும் தோல் ஒவ்வாமைக்கு நிவாரணம் அளிக்கிறது.',
        dosage: 'தினமும் இரவில் 1 மாத்திரை (10mg).',
        sideEffects: 'லேசான தூக்கம், வாய் வறட்சி, சோர்வு ஏற்படலாம்.',
        warnings: 'வாகனம் ஓட்டுவதைத் தவிர்க்கவும். மது அருந்த வேண்டாம்.',
        ageLimit: '6 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு ஏற்றது.',
        pregnancySafety: 'மருத்துவர் ஆலோசனையுடன் மட்டுமே பயன்படுத்தவும்.',
        storageInstructions: '30°C-க்கு கீழ் உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'உணவுடன் அல்லது உணவின்றி இரவில் எடுக்கலாம்.',
        howItWorks: 'உடலில் ஹிஸ்டமைன் ஏற்பிகளைத் தடுத்து ஒவ்வாமையை நிறுத்துகிறது.',
        bodyImpact: 'respiratory'
      }
    },
    {
      id: 9, _id: 9,
      name: 'Metformin', nameTa: 'மெட்ஃபார்மின்',
      genericName: 'Metformin Hydrochloride 500mg', genericNameTa: 'மெட்ஃபார்மின் ஹைட்ரோகுளோரைடு 500mg',
      manufacturer: 'USV Private Limited', manufacturerTa: 'யுஎஸ்வி பிரைவேட் லிமிடெட்',
      type: 'Tablet', form: 'Tablet', category: 'Diabetes', price: 72.00, isDangerous: true, stock: 290, image: '',
      shortDescriptionEn: 'First-line glycemic control therapy improving insulin sensitivity in Type 2 diabetes.',
      shortDescriptionTa: 'வகை 2 நீரிழிவு நோயில் இரத்த சர்க்கரை அளவைக் கட்டுப்படுத்தும் முதல் நிலை மருந்து.',
      usage: 'Lowers fasting & post-meal blood glucose in Type 2 diabetes mellitus.',
      usageTa: 'வகை 2 நீரிழிவு நோயில் இரத்த சர்க்கரை அளவை சீராக வைத்திருக்கிறது.',
      detailsEn: {
        usage: 'Controls blood sugar levels in patients with Type 2 diabetes mellitus and PCOS insulin resistance.',
        dosage: '500mg once or twice daily with meals, strictly as prescribed by physician.',
        sideEffects: 'Mild nausea, bloating, loose stools, or metallic taste during initial weeks.',
        warnings: 'Rx ONLY. Monitor renal function annually; avoid heavy alcohol consumption.',
        ageLimit: 'Adults and children 10+ years under medical supervision.',
        pregnancySafety: 'Consult endocrinologist/OB-GYN; insulin may be preferred during pregnancy.',
        storageInstructions: 'Store below 25°C away from moisture.',
        expiryAwareness: 'Discard if foil is damaged or tablets appear crumbly.',
        foodRelation: 'Take strictly with or immediately after meals to prevent GI upset.',
        howItWorks: 'Decreases hepatic glucose output and enhances peripheral tissue insulin sensitivity.',
        bodyImpact: 'digestive'
      },
      detailsTa: {
        usage: 'வகை 2 நீரிழிவு நோயில் இரத்த சர்க்கரை அளவைக் கட்டுப்படுத்தப் பயன்படுகிறது.',
        dosage: 'மருத்துவர் பரிந்துரையின்படி உணவுடன் தினமும் 1-2 மாத்திரைகள் (500mg).',
        sideEffects: 'ஆரம்ப நாட்களில் லேசான குமட்டல், வயிற்று உப்புசம் ஏற்படலாம்.',
        warnings: 'மருத்துவர் பரிந்துரை அவசியம். மதுவைத் தவிர்க்கவும்.',
        ageLimit: '10 வயதுக்கு மேற்பட்டவர்களுக்கு மருத்துவ கண்காணிப்பில்.',
        pregnancySafety: 'கர்ப்ப காலத்தில் மருத்துவரை அணுகவும்.',
        storageInstructions: '25°C-க்கு கீழ் உலர்ந்த இடத்தில் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'கண்டிப்பாக உணவுடன் அல்லது உணவுக்குப் பின் உட்கொள்ளவும்.',
        howItWorks: 'கல்லீரலில் குளுக்கோஸ் உற்பத்தியைக் குறைத்து இன்சுலின் செயல்திறனை அதிகரிக்கிறது.',
        bodyImpact: 'digestive'
      }
    },
    {
      id: 10, _id: 10,
      name: 'Atorvastatin', nameTa: 'அடோர்வாஸ்டாடின்',
      genericName: 'Atorvastatin Calcium 20mg', genericNameTa: 'அடோர்வாஸ்டாடின் கால்சியம் 20mg',
      manufacturer: 'Pfizer Ltd', manufacturerTa: 'ஃபைசர் லிமிடெட்',
      type: 'Tablet', form: 'Tablet', category: 'Heart & BP', price: 145.00, isDangerous: true, stock: 225, image: '',
      shortDescriptionEn: 'Cardioprotective statin therapy to lower LDL cholesterol and triglycerides.',
      shortDescriptionTa: 'கெட்ட கொழுப்பைக் குறைத்து இதயத்தைப் பாதுகாக்கும் ஸ்டேட்டின் மருந்து.',
      usage: 'Reduces LDL cholesterol and lowers long-term risk of heart attack and stroke.',
      usageTa: 'கெட்ட கொழுப்பைக் குறைத்து மாரடைப்பு அபாயத்தைத் தடுக்கிறது.',
      detailsEn: {
        usage: 'Lowers high LDL cholesterol and triglycerides while reducing cardiovascular event risk.',
        dosage: '1 tablet (10mg-20mg) once daily, preferably at night after dinner.',
        sideEffects: 'Mild muscle ache, fatigue, headache, or transient liver enzyme elevation.',
        warnings: 'Rx ONLY. Report unexplained muscle pain immediately. Avoid grapefruit juice.',
        ageLimit: 'Adults and pediatric familial hypercholesterolemia (10+ years).',
        pregnancySafety: 'Contraindicated in pregnancy and breastfeeding.',
        storageInstructions: 'Store below 30°C in a dry place.',
        expiryAwareness: 'Do not use past expiration date.',
        foodRelation: 'Can be taken with or without food; keep timing consistent each evening.',
        howItWorks: 'Inhibits HMG-CoA reductase in the liver to reduce endogenous LDL synthesis.',
        bodyImpact: 'circulatory'
      },
      detailsTa: {
        usage: 'அதிக கெட்ட கொழுப்பைக் குறைத்து மாரடைப்பு மற்றும் பக்கவாத அபாயத்தைக் குறைக்கிறது.',
        dosage: 'தினமும் இரவில் 1 மாத்திரை, மருத்துவர் அறிவுறுத்தலின்படி.',
        sideEffects: 'லேசான தசை வலி, தலைவலி, சோர்வு ஏற்படலாம்.',
        warnings: 'மருத்துவர் சீட்டு அவசியம். கடுமையான தசை வலி இருந்தால் மருத்துவரிடம் தெரிவிக்கவும்.',
        ageLimit: 'பெரியவர்களுக்கு பரிந்துரைக்கப்படுகிறது.',
        pregnancySafety: 'கர்ப்ப காலத்தில் பாதுகாப்பற்றது; பயன்படுத்தக் கூடாது.',
        storageInstructions: '30°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'ஒவ்வொரு நாளும் ஒரே நேரத்தில் இரவில் எடுக்கவும்.',
        howItWorks: 'கல்லீரலில் HMG-CoA நொதியைத் தடுத்து கெட்ட கொழுப்பு உற்பத்தியைக் குறைக்கிறது.',
        bodyImpact: 'circulatory'
      }
    },
    {
      id: 11, _id: 11,
      name: 'Pantoprazole', nameTa: 'பான்டோபிரசோல்',
      genericName: 'Pantoprazole Sodium 40mg', genericNameTa: 'பான்டோபிரசோல் சோடியம் 40mg',
      manufacturer: 'Sun Pharmaceutical', manufacturerTa: 'சன் பார்மாசூட்டிகல்',
      type: 'Tablet', form: 'Tablet', category: 'Stomach', price: 95.00, isDangerous: false, stock: 375, image: '',
      shortDescriptionEn: 'Proton pump inhibitor (PPI) for acid reflux, GERD, gastritis, and heartburn.',
      shortDescriptionTa: 'நெஞ்செரிச்சல், அமிலத்தன்மை மற்றும் வயிற்றுப் புண்ணுக்கான மருந்து.',
      usage: 'Reduces excess stomach acid in GERD, heartburn, and peptic ulcer healing.',
      usageTa: 'வயிற்று அமிலத்தைக் குறைத்து நெஞ்செரிச்சல் மற்றும் அல்சரை குணமாக்குகிறது.',
      detailsEn: {
        usage: 'Treats acid reflux (GERD), heartburn, gastritis, and protects stomach lining during NSAID therapy.',
        dosage: '1 enteric-coated tablet (40mg) once daily 30 minutes before breakfast. Swallow whole.',
        sideEffects: 'Occasional headache, mild bloating, or dry mouth.',
        warnings: 'Do not crush or chew enteric-coated tablet. Prolonged use (>1 yr) may lower B12/magnesium.',
        ageLimit: 'Adults and children 5+ years (weight-adjusted).',
        pregnancySafety: 'Use during pregnancy only if clearly advised by obstetrician.',
        storageInstructions: 'Keep in moisture-proof blister pack below 25°C.',
        expiryAwareness: 'Check strip expiry; moisture degrades enteric coating.',
        foodRelation: 'Best taken on an empty stomach 30-45 minutes prior to breakfast.',
        howItWorks: 'Irreversibly inhibits gastric parietal cell H+/K+-ATPase proton pumps.',
        bodyImpact: 'digestive'
      },
      detailsTa: {
        usage: 'நெஞ்செரிச்சல், அமில எதுக்களிப்பு மற்றும் வயிற்றுப் புண்ணுக்கு சிகிச்சையளிக்கிறது.',
        dosage: 'காலை உணவுக்கு 30 நிமிடங்களுக்கு முன் 1 மாத்திரை (40mg). மெல்லாமல் முழுமையாக விழுங்கவும்.',
        sideEffects: 'அரிதாக தலைவலி அல்லது லேசான வயிற்று உப்புசம்.',
        warnings: 'மாத்திரையை உடைக்கவோ மெல்லவோ வேண்டாம்.',
        ageLimit: 'பெரியவர்களுக்கு 40mg அளவு.',
        pregnancySafety: 'மருத்துவர் ஆலோசனையின் பேரில் மட்டுமே எடுக்கவும்.',
        storageInstructions: '25°C-க்கு கீழ் ஈரப்பதம் இல்லாத இடத்தில் வைக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'காலை வெறும் வயிற்றில் உணவுக்கு 30 நிமிடம் முன் எடுக்கவும்.',
        howItWorks: 'வயிற்றில் அதிகப்படியான அமிலம் சுரப்பதைத் தடுக்கிறது.',
        bodyImpact: 'digestive'
      }
    },
    {
      id: 12, _id: 12,
      name: 'ORS', nameTa: 'ஓஆர்எஸ் (உப்பு சர்க்கரை கரைசல்)',
      genericName: 'WHO Oral Rehydration Salts', genericNameTa: 'வாய்வழி நீரேற்ற உப்புகள்',
      manufacturer: 'FDC Limited (Electral)', manufacturerTa: 'எஃப்டிசி லிமிடெட்',
      type: 'Powder', form: 'Powder', category: 'Stomach', price: 22.00, isDangerous: false, stock: 850, image: '',
      shortDescriptionEn: 'WHO-formula electrolyte powder for rapid rehydration in diarrhea & heat fatigue.',
      shortDescriptionTa: 'நீரிழப்பு, வயிற்றுப்போக்கு மற்றும் வெப்ப சோர்வுக்கு உடனடி நீரேற்ற கரைசல்.',
      usage: 'Restores essential fluids, sodium, and potassium lost due to dehydration or diarrhea.',
      usageTa: 'நீர்ச்சத்து மற்றும் எலக்ட்ரோலைட் குறைபாட்டை உடனடியாக சரிசெய்கிறது.',
      detailsEn: {
        usage: 'Restores fluids and electrolytes lost from diarrhea, vomiting, fever, or summer heat exhaustion.',
        dosage: 'Dissolve 1 full sachet in 1 liter of clean drinking water. Sip frequently throughout the day.',
        sideEffects: 'Extremely safe across all ages; avoid gulping too quickly to prevent nausea.',
        warnings: 'Never boil after mixing. Discard unused solution after 24 hours.',
        ageLimit: 'Safe for infants, children, adults, and seniors.',
        pregnancySafety: '100% safe during pregnancy and lactation.',
        storageInstructions: 'Store unopened sachets in a cool, dry place.',
        expiryAwareness: 'Ensure powder is free-flowing without moisture clumps.',
        foodRelation: 'Sip continuously independent of meal timings.',
        howItWorks: 'Activates intestinal sodium-glucose cotransport for rapid water absorption.',
        bodyImpact: 'digestive'
      },
      detailsTa: {
        usage: 'வயிற்றுப்போக்கு, வாந்தி மற்றும் வெப்ப சோர்வால் இழந்த நீர்ச்சத்து மற்றும் உப்புகளை மீட்டெடுக்கிறது.',
        dosage: '1 முழு பாக்கெட்டை 1 லிட்டர் சுத்தமான குடிநீரில் கரைத்து சிறிது சிறிதாக பருகவும்.',
        sideEffects: 'அனைத்து வயதினருக்கும் மிகவும் பாதுகாப்பானது.',
        warnings: 'கரைத்த பின் கொதிக்க வைக்க வேண்டாம். 24 மணி நேரத்திற்குள் பயன்படுத்தவும்.',
        ageLimit: 'குழந்தைகள் முதல் முதியவர்கள் வரை அனைவருக்கும் பாதுகாப்பானது.',
        pregnancySafety: 'கர்ப்பம் மற்றும் பாலூட்டும் காலங்களில் முற்றிலும் பாதுகாப்பானது.',
        storageInstructions: 'குளிர்ந்த உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'கட்டியாக இல்லாமல் இருப்பதை உறுதிசெய்யவும்.',
        foodRelation: 'நாள் முழுவதும் தொடர்ந்து பருகலாம்.',
        howItWorks: 'குடலில் நீர் மற்றும் எலக்ட்ரோலைட் உறிஞ்சுதலை விரைவுபடுத்துகிறது.',
        bodyImpact: 'digestive'
      }
    },
    {
      id: 13, _id: 13,
      name: 'Vitamin C', nameTa: 'வைட்டமின் சி',
      genericName: 'Ascorbic Acid 500mg', genericNameTa: 'அஸ்கார்பிக் அமிலம் 500mg',
      manufacturer: 'Abbott Healthcare (Limcee)', manufacturerTa: 'அபோட் ஹெல்த்கேர் (லிம்சி)',
      type: 'Tablet', form: 'Tablet', category: 'Vitamins', price: 55.00, isDangerous: false, stock: 520, image: '',
      shortDescriptionEn: 'Chewable antioxidant Vitamin C supporting immunity, collagen, and iron absorption.',
      shortDescriptionTa: 'நோய் எதிர்ப்பு சக்தி மற்றும் இரும்புச்சத்து உறிஞ்சுதலுக்கான மெல்லும் வைட்டமின் சி.',
      usage: 'Boosts immune defense, aids collagen wound healing, and enhances iron uptake.',
      usageTa: 'நோய் எதிர்ப்பு சக்தியை அதிகரித்து, காயம் ஆறுவதை விரைவுபடுத்துகிறது.',
      detailsEn: {
        usage: 'Treats Vitamin C deficiency, supports immunity, collagen repair, and enhances iron absorption.',
        dosage: '1 chewable tablet (500mg) daily after breakfast.',
        sideEffects: 'Safe at daily doses; very high doses (>2000mg) may cause stomach cramps.',
        warnings: 'Consult doctor before high-dose supplementation if prone to kidney stones.',
        ageLimit: 'Chewable tablets suitable for ages 6+ and adults.',
        pregnancySafety: 'Safe at recommended daily doses; helps iron absorption in maternity care.',
        storageInstructions: 'Store below 25°C protected from light and moisture.',
        expiryAwareness: 'Discard if tablets darken to brown due to oxidation.',
        foodRelation: 'Take after breakfast or alongside evening iron supplements.',
        howItWorks: 'Neutralizes free radicals and acts as an essential cofactor in immune & collagen synthesis.',
        bodyImpact: 'digestive'
      },
      detailsTa: {
        usage: 'நோய் எதிர்ப்பு சக்தியை அதிகரித்து, தோல் ஆரோக்கியம் மற்றும் இரும்புச்சத்து உறிஞ்சுதலை மேம்படுத்துகிறது.',
        dosage: 'காலை உணவுக்குப் பின் தினமும் 1 மெல்லும் மாத்திரை (500mg).',
        sideEffects: 'தினசரி அளவில் பாதுகாப்பானது; மிக அதிக அளவு வயிற்று உபாதை ஏற்படுத்தலாம்.',
        warnings: 'சிறுநீரகக் கற்கள் உள்ளவர்கள் மருத்துவரிடம் கலந்தாலோசிக்கவும்.',
        ageLimit: '6 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு ஏற்றது.',
        pregnancySafety: 'பரிந்துரைக்கப்பட்ட அளவில் பாதுகாப்பானது.',
        storageInstructions: '25°C-க்கு கீழ் ஒளியிலிருந்து விலகி வைக்கவும்.',
        expiryAwareness: 'நிறமாற்றம் அடைந்த மாத்திரைகளைத் தவிர்க்கவும்.',
        foodRelation: 'காலை உணவுக்குப் பின் எடுத்துக்கொள்ளவும்.',
        howItWorks: 'ஆன்டிஆக்ஸிடன்ட்டாக செயல்பட்டு நோய் எதிர்ப்பு செல்களை பலப்படுத்துகிறது.',
        bodyImpact: 'digestive'
      }
    },
    {
      id: 14, _id: 14,
      name: 'Zinc', nameTa: 'ஜிங்க் (துத்தநாகம்)',
      genericName: 'Elemental Zinc 50mg (Zincovit)', genericNameTa: 'துத்தநாகம் 50mg',
      manufacturer: 'Apex Laboratories', manufacturerTa: 'அபெக்ஸ் லேபாரட்டரீஸ்',
      type: 'Tablet', form: 'Tablet', category: 'Vitamins', price: 98.00, isDangerous: false, stock: 310, image: '',
      shortDescriptionEn: 'Essential trace mineral supporting cellular immunity and viral recovery.',
      shortDescriptionTa: 'நோய் எதிர்ப்பு சக்தி மற்றும் உடல் மீட்புக்கான அத்தியாவசிய துத்தநாக சத்து.',
      usage: 'Supports immune cell recovery, skin repair, and metabolic enzyme activity.',
      usageTa: 'நோய் எதிர்ப்பு சக்தி, தோல் நலம் மற்றும் வளர்சிதை மாற்றத்திற்கு உதவுகிறது.',
      detailsEn: {
        usage: 'Replenishes zinc levels during viral recovery, supports immune defense and wound healing.',
        dosage: '1 tablet daily after lunch for 14-30 days.',
        sideEffects: 'Mild metallic taste or nausea if taken on an empty stomach.',
        warnings: 'Space 2 hours apart from certain antibiotics (tetracyclines/fluoroquinolones).',
        ageLimit: 'Adult formulation for ages 12+.',
        pregnancySafety: 'Safe within daily prenatal mineral allowances.',
        storageInstructions: 'Keep tightly sealed below 30°C.',
        expiryAwareness: 'Verify strip expiry before consumption.',
        foodRelation: 'Take immediately after lunch or dinner.',
        howItWorks: 'Essential cofactor for over 300 immune, antioxidant, and tissue-repair enzymes.',
        bodyImpact: 'digestive'
      },
      detailsTa: {
        usage: 'வைரஸ் காய்ச்சலுக்குப் பின் உடல் மீட்பு மற்றும் நோய் எதிர்ப்பு சக்திக்கு உதவுகிறது.',
        dosage: 'மதிய உணவுக்குப் பின் தினமும் 1 மாத்திரை.',
        sideEffects: 'வெறும் வயிற்றில் எடுத்தால் லேசான குமட்டல் ஏற்படலாம்.',
        warnings: 'சில ஆன்டிபயாடிக்குகளுடன் 2 மணி நேர இடைவெளி விடவும்.',
        ageLimit: '12 வயதுக்கு மேற்பட்டவர்களுக்கு ஏற்றது.',
        pregnancySafety: 'மருத்துவர் பரிந்துரைத்த அளவில் பாதுகாப்பானது.',
        storageInstructions: '30°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'மதிய அல்லது இரவு உணவுக்குப் பின் உட்கொள்ளவும்.',
        howItWorks: '300-க்கும் மேற்பட்ட நோய் எதிர்ப்பு மற்றும் திசு சீரமைப்பு நொதிகளுக்கு உதவுகிறது.',
        bodyImpact: 'digestive'
      }
    },
    {
      id: 15, _id: 15,
      name: 'Neurobion Forte', nameTa: 'நியூரோபியான் ஃபோர்ட்',
      genericName: 'Vitamin B1 + B6 + B12 Neurotropic Complex', genericNameTa: 'வைட்டமின் B1 + B6 + B12 நரம்பு சத்து',
      manufacturer: 'Procter & Gamble Health', manufacturerTa: 'ப்ராக்டர் & கேம்பிள் ஹெல்த்',
      type: 'Tablet', form: 'Tablet', category: 'Neurology', price: 48.00, isDangerous: false, stock: 420, image: '',
      shortDescriptionEn: 'Clinical neurotropic B-vitamin complex for tingling, numbness, and nerve health.',
      shortDescriptionTa: 'கை கால் மரத்துப்போதல் மற்றும் நரம்பு பலவீனத்திற்கான வைட்டமின் B காம்ப்ளக்ஸ்.',
      usage: 'Nourishes nerve fibers, relieves tingling/numbness, and prevents Vitamin B12 deficiency.',
      usageTa: 'நரம்பு ஆரோக்கியத்தை மேம்படுத்தி, மரத்துப்போதல் மற்றும் நரம்பு வலியைக் குறைக்கிறது.',
      detailsEn: {
        usage: 'Supports peripheral nerve regeneration, relieves diabetic tingling/numbness, and corrects B-vitamin deficiency.',
        dosage: '1 tablet daily after breakfast or as advised by neurologist.',
        sideEffects: 'Harmless bright yellow urine discoloration (from B2). Rarely mild stomach upset.',
        warnings: 'Avoid excessive B6 dosing over prolonged periods without physician supervision.',
        ageLimit: 'Adults and adolescents 14+ years.',
        pregnancySafety: 'Safe when prescribed by OB-GYN.',
        storageInstructions: 'Store below 25°C away from moisture.',
        expiryAwareness: 'Check strip expiry; coated tablets should remain smooth and intact.',
        foodRelation: 'Take after breakfast with water.',
        howItWorks: 'Vitamins B1, B6, and B12 synergistically support myelin sheath repair and nerve conduction.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'நரம்பு மண்டலத்தை வலுப்படுத்தி, கை கால் மரத்துப்போதல் மற்றும் வைட்டமின் B12 குறைபாட்டை சரிசெய்கிறது.',
        dosage: 'காலை உணவுக்குப் பின் தினமும் 1 மாத்திரை.',
        sideEffects: 'சிறுநீர் மஞ்சள் நிறமாக மாறுவது சாதாரணமானது.',
        warnings: 'மருத்துவர் ஆலோசனை இன்றி அதிக அளவு எடுக்க வேண்டாம்.',
        ageLimit: '14 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு.',
        pregnancySafety: 'மருத்துவர் பரிந்துரையின் பேரில் பாதுகாப்பானது.',
        storageInstructions: '25°C-க்கு கீழ் சேமிக்கவும்.',
        expiryAwareness: 'காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'காலை உணவுக்குப் பின் தண்ணீருடன் எடுக்கவும்.',
        howItWorks: 'வைட்டமின் B1, B6, B12 இணைந்து நரம்பு உறைகளைப் புதுப்பிக்கின்றன.',
        bodyImpact: 'brain'
      }
    },
    {
      id: 16, _id: 16,
      name: 'JointFlex', nameTa: 'ஜாயின்ட்ஃப்ளெக்ஸ்',
      genericName: 'Glucosamine + Chondroitin + MSM + Diclofenac Gel', genericNameTa: 'குளுக்கோசமைன் + காண்ட்ராய்டின் + வலி நிவாரணி',
      manufacturer: 'Medcare OrthoLabs', manufacturerTa: 'மெட்கேர் ஆர்த்தோலேப்ஸ்',
      type: 'Cream', form: 'Cream', category: 'Orthopedic', price: 245.00, isDangerous: false, stock: 185, image: '',
      shortDescriptionEn: 'Targeted topical & cartilage-support formula for knee stiffness and joint mobility.',
      shortDescriptionTa: 'மூட்டு இறுக்கம், முழங்கால் வலி மற்றும் எலும்பு இயக்கத்திற்கான மருந்து.',
      usage: 'Relieves osteoarthritis stiffness, knee pain, lower backache, and sports joint strain.',
      usageTa: 'மூட்டுவலி, முழங்கால் இறுக்கம் மற்றும் விளையாட்டு காய வலியைத் தணிக்கிறது.',
      detailsEn: {
        usage: 'Provides localized orthopedic pain relief for knee osteoarthritis, sprains, and post-physio soreness.',
        dosage: 'Apply a thin layer to affected joint 2-3 times daily and massage gently.',
        sideEffects: 'Rare mild skin warmth or redness at application site.',
        warnings: 'For external use only. Do not apply to broken skin, open surgical incisions, or eyes.',
        ageLimit: 'Suitable for adults and seniors 16+ years.',
        pregnancySafety: 'Consult doctor before topical NSAID use in third trimester.',
        storageInstructions: 'Keep cap tightly closed below 30°C.',
        expiryAwareness: 'Check crimp seal on tube for expiry date.',
        foodRelation: 'Topical application — independent of meals.',
        howItWorks: 'Penetrates deep peri-articular tissue to calm localized inflammation and improve joint flexibility.',
        bodyImpact: 'musculoskeletal'
      },
      detailsTa: {
        usage: 'மூட்டு வலி, முழங்கால் இறுக்கம் மற்றும் தசைப்பிடிப்புக்கு உள்ளூர் நிவாரணம் அளிக்கிறது.',
        dosage: 'வலி உள்ள மூட்டில் தினமும் 2-3 முறை மென்மையாக தடவவும்.',
        sideEffects: 'அரிதாக தடவிய இடத்தில் லேசான வெப்ப உணர்வு ஏற்படலாம்.',
        warnings: 'வெளிப்புற பயன்பாட்டிற்கு மட்டுமே. திறந்த காயங்களில் தடவ வேண்டாம்.',
        ageLimit: '16 வயது மற்றும் அதற்கு மேற்பட்டவர்களுக்கு.',
        pregnancySafety: 'கர்ப்ப காலத்தில் மருத்துவர் ஆலோசனை பெறவும்.',
        storageInstructions: 'மூடியை இறுக்கமாக மூடி 30°C-க்கு கீழ் வைக்கவும்.',
        expiryAwareness: 'டியூபில் உள்ள காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'வெளிப்புற பூச்சு — உணவுக்கு தொடர்பில்லை.',
        howItWorks: 'மூட்டு திசுக்களில் ஆழமாக ஊடுருவி வீக்கம் மற்றும் வலியைக் குறைக்கிறது.',
        bodyImpact: 'musculoskeletal'
      }
    },
    {
      id: 17, _id: 17,
      name: 'Kids Cough Syrup', nameTa: 'குழந்தைகள் இருமல் சிரப்',
      genericName: 'Dextromethorphan + Ambroxol Pediatric Suspension', genericNameTa: 'குழந்தைகள் சளி மற்றும் இருமல் மருந்து',
      manufacturer: 'Medcare Pediatrics', manufacturerTa: 'மெட்கேர் குழந்தை நல மருந்தகம்',
      type: 'Syrup', form: 'Syrup', category: 'Children', price: 88.00, isDangerous: false, stock: 230, image: '',
      shortDescriptionEn: 'Gentle alcohol-free berry-flavored syrup for pediatric wet & dry cough relief.',
      shortDescriptionTa: 'குழந்தைகளின் சளி மற்றும் இருமலுக்கு ஆல்கஹால் இல்லாத மென்மையான சிரப்.',
      usage: 'Soothes throat irritation, loosens chest mucus, and calms nighttime coughing in children.',
      usageTa: 'குழந்தைகளின் தொண்டை கரகரப்பு மற்றும் நெஞ்சு சளியை மென்மையாக குறைக்கிறது.',
      detailsEn: {
        usage: 'Alcohol-free pediatric formulation to loosen mucus and soothe dry or productive cough in children.',
        dosage: 'Ages 2-5 yrs: 2.5ml twice daily; Ages 6-11 yrs: 5ml twice daily using measuring cup.',
        sideEffects: 'Occasional mild sleepiness or slight stomach upset.',
        warnings: 'Do not give to infants under 2 years without pediatrician prescription. Shake well before use.',
        ageLimit: 'Children aged 2 to 12 years.',
        pregnancySafety: 'Pediatric formulation.',
        storageInstructions: 'Store upright below 25°C away from direct sunlight.',
        expiryAwareness: 'Use within 30 days of opening bottle seal.',
        foodRelation: 'Give after meals with lukewarm water.',
        howItWorks: 'Thins bronchial mucus for easier clearance while calming cough reflex receptors.',
        bodyImpact: 'respiratory'
      },
      detailsTa: {
        usage: 'குழந்தைகளின் வறட்டு மற்றும் சளி இருமலைத் தணிக்க ஆல்கஹால் இல்லாத மென்மையான சிரப்.',
        dosage: '2-5 வயது: 2.5ml தினமும் 2 முறை; 6-11 வயது: 5ml தினமும் 2 முறை அளவு கப் மூலம்.',
        sideEffects: 'லேசான தூக்கம் ஏற்படலாம்.',
        warnings: '2 வயதுக்கு கீழ் உள்ள குழந்தைகளுக்கு மருத்துவர் பரிந்துரை இன்றி கொடுக்க வேண்டாம்.',
        ageLimit: '2 முதல் 12 வயது குழந்தைகளுக்கு.',
        pregnancySafety: 'குழந்தைகளுக்கான மருந்து.',
        storageInstructions: '25°C-க்கு கீழ் சூரிய ஒளி படாத இடத்தில் வைக்கவும்.',
        expiryAwareness: 'திறந்த 30 நாட்களுக்குள் பயன்படுத்தவும்.',
        foodRelation: 'உணவுக்குப் பின் கொடுக்கவும்.',
        howItWorks: 'நெஞ்சு சளியை இளக்கி சுவாசத்தை எளிதாக்குகிறது.',
        bodyImpact: 'respiratory'
      }
    },
    {
      id: 18, _id: 18,
      name: 'Emergency Med Kit', nameTa: 'அவசர மருத்துவ கிட்',
      genericName: 'First-Aid Antiseptic + ORS + Bandages + Aspirin 325mg', genericNameTa: 'முதலுதவி ஆன்டிசெப்டிக் + பேண்டேஜ் + அவசர மருந்துகள்',
      manufacturer: 'Medcare Rapid Response', manufacturerTa: 'மெட்கேர் அவசர பிரிவு',
      type: 'Device', form: 'Device', category: 'Emergency', price: 499.00, isDangerous: false, stock: 95, image: '',
      shortDescriptionEn: 'Hospital-grade home & travel rapid first-aid kit with antiseptic, gauze, ORS, and thermometer.',
      shortDescriptionTa: 'வீடு மற்றும் பயணத்திற்கான முழுமையான முதலுதவி அவசர மருத்துவ தொகுப்பு.',
      usage: 'Immediate wound cleaning, minor burn care, dehydration rescue, and fever triage.',
      usageTa: 'உடனடி காயம் சுத்தம் செய்தல், முதலுதவி மற்றும் அவசர கால பராமரிப்பு.',
      detailsEn: {
        usage: 'Complete rapid first-aid kit containing povidone-iodine swabs, sterile gauze, adhesive bandages, ORS sachets, and digital thermometer.',
        dosage: 'Follow printed color-coded emergency triage cards inside the kit.',
        sideEffects: 'External antiseptics may briefly sting on open scrapes.',
        warnings: 'For severe trauma, chest pain, or breathing distress, trigger Medcare Emergency SOS immediately.',
        ageLimit: 'Suitable for household emergency readiness (adult supervision required).',
        pregnancySafety: 'External first-aid components safe for all household members.',
        storageInstructions: 'Keep in a visible, cool, dry location accessible during emergencies.',
        expiryAwareness: 'Audit kit contents every 6 months and replace expired sterile dressings.',
        foodRelation: 'Emergency first-aid kit.',
        howItWorks: 'Provides immediate stabilization supplies to prevent infection and bridge critical minutes before EMS arrival.',
        bodyImpact: 'circulatory'
      },
      detailsTa: {
        usage: 'காயம் சுத்தம் செய்யும் ஆன்டிசெப்டிக், ஸ்டெரைல் காஸ், பேண்டேஜ், ORS மற்றும் டிஜிட்டல் தெர்மாமீட்டர் கொண்ட தொகுப்பு.',
        dosage: 'கிட்டில் உள்ள அவசர முதலுதவி வழிகாட்டியைப் பின்பற்றவும்.',
        sideEffects: 'ஆன்டிசெப்டிக் காயத்தில் லேசான எரிச்சல் ஏற்படுத்தலாம்.',
        warnings: 'கடுமையான காயம் அல்லது நெஞ்சு வலி ஏற்பட்டால் உடனடியாக Emergency SOS அழுத்தவும்.',
        ageLimit: 'வீட்டில் உள்ள அனைவருக்கும் அவசர பயன்பாட்டிற்கு (பெரியவர்கள் மேற்பார்வையில்).',
        pregnancySafety: 'வெளிப்புற முதலுதவி பொருட்கள் பாதுகாப்பானவை.',
        storageInstructions: 'அவசர காலத்தில் எளிதாக எடுக்கும் உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'ஒவ்வொரு 6 மாதங்களுக்கும் காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'அவசர முதலுதவி தொகுப்பு.',
        howItWorks: 'ஆம்புலன்ஸ் வரும் வரை உடனடி முதலுதவி மற்றும் தொற்று தடுப்பு வழங்குகிறது.',
        bodyImpact: 'circulatory'
      }
    },
    {
      id: 19, _id: 19,
      name: 'Melatonin Plus', nameTa: 'மெலடோனின் பிளஸ்',
      genericName: 'Melatonin 3mg + L-Theanine 100mg + Chamomile', genericNameTa: 'மெலடோனின் 3mg + எல்-தியானின் 100mg',
      manufacturer: 'Serenity Sleep Labs', manufacturerTa: 'செரினிட்டி ஸ்லீப் லேப்ஸ்',
      type: 'Tablet', form: 'Tablet', category: 'Sleep', price: 295.00, isDangerous: false, stock: 160, image: '',
      shortDescriptionEn: 'Non-habit-forming circadian rhythm sleep support with calming L-Theanine.',
      shortDescriptionTa: 'இயற்கையான ஆழ்ந்த தூக்கத்திற்கான பழக்கமாகாத மெலடோனின் மாத்திரை.',
      usage: 'Resets circadian sleep cycle, eases jet lag, and reduces sleep-onset insomnia.',
      usageTa: 'தூக்க சுழற்சியை சீராக்கி, இரவு தூக்கமின்மை மற்றும் மன அழுத்தத்தைக் குறைக்கிறது.',
      symptomsEn: 'Difficulty falling asleep, jet lag, shift-work circadian disruption, evening restlessness.',
      symptomsTa: 'தூக்கம் வராமல் தவித்தல், பயண சோர்வு, இரவு பணி தூக்க மாற்றம்.',
      whenToAvoidEn: 'Avoid before driving, during pregnancy without doctor approval, or with sedatives.',
      whenToAvoidTa: 'வாகனம் ஓட்டும் முன்பும், மருத்துவர் ஆலோசனை இன்றி கர்ப்ப காலத்திலும் தவிர்க்கவும்.',
      detailsEn: {
        usage: 'Supports faster sleep onset and deeper circadian sleep quality without next-morning grogginess.',
        dosage: '1 tablet 30-45 minutes before intended bedtime.',
        sideEffects: 'Mild morning grogginess or vivid dreams if taken too late at night.',
        warnings: 'Do not drive or operate machinery for 6 hours after taking. Avoid alcohol.',
        ageLimit: 'Adults aged 18 and above.',
        pregnancySafety: 'Consult OB-GYN before using sleep supplements during pregnancy.',
        storageInstructions: 'Keep in a dark, cool cabinet below 25°C.',
        expiryAwareness: 'Ensure bottle desiccant stays intact and check expiry date.',
        foodRelation: 'Take 30 minutes before bed with a sip of water; dim screens afterward.',
        howItWorks: 'Signals the suprachiasmatic nucleus in the brain that biological night has begun while L-Theanine promotes calm alpha waves.',
        bodyImpact: 'brain'
      },
      detailsTa: {
        usage: 'விரைவாக தூக்கம் வரவும், ஆழ்ந்த இரவு ஓய்வு பெறவும் உதவுகிறது.',
        dosage: 'தூங்குவதற்கு 30-45 நிமிடங்களுக்கு முன் 1 மாத்திரை.',
        sideEffects: 'மிகத் தாமதமாக எடுத்தால் காலையில் லேசான மந்தநிலை ஏற்படலாம்.',
        warnings: 'எடுத்த பின் 6 மணி நேரம் வாகனம் ஓட்ட வேண்டாம்.',
        ageLimit: '18 வயது மற்றும் அதற்கு மேற்பட்ட பெரியவர்களுக்கு.',
        pregnancySafety: 'கர்ப்ப காலத்தில் மருத்துவரிடம் கலந்தாலோசிக்கவும்.',
        storageInstructions: '25°C-க்கு கீழ் இருண்ட உலர்ந்த இடத்தில் வைக்கவும்.',
        expiryAwareness: 'பாட்டிலில் உள்ள காலாவதி தேதியை சரிபார்க்கவும்.',
        foodRelation: 'படுக்கைக்கு 30 நிமிடம் முன் தண்ணீருடன் உட்கொள்ளவும்.',
        howItWorks: 'மூளையின் தூக்க கடிகாரத்தை இயற்கையாக சீராக்கி மன அமைதியைத் தருகிறது.',
        bodyImpact: 'brain'
      }
    }
  ];

  return {
    profiles,
    doctors,
    appointments,
    prescriptions,
    reports,
    messages,
    emergencies,
    nurse_tasks,
    nurse_attendance,
    vitals,
    notifications,
    pregnancy_registrations,
    pregnancy_logs,
    pregnancy_reminders,
    pregnancy_room_bookings,
    family_links,
    nurse_requests,
    complaints,
    catalog_medicines
  };
}

class MockDatabase {
  constructor() {
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(raw);
        console.log('📦 Loaded existing Mock Database from disk.');
        return;
      }
      if (IS_SERVERLESS && fs.existsSync(BUNDLED_DB_FILE)) {
        const raw = fs.readFileSync(BUNDLED_DB_FILE, 'utf8');
        this.data = JSON.parse(raw);
        console.log('📦 Loaded bundled Mock Database seed (serverless).');
        return;
      }
    } catch (e) {
      console.warn('Could not read existing mock database file, re-initializing fresh seed:', e.message);
    }
    this.data = createInitialMockData();
    this.save();
    console.log('🌱 Generated and saved fresh Mock Database seed to disk.');
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to save mock database to disk:', e.message);
    }
  }

  reset() {
    this.data = createInitialMockData();
    this.save();
  }

  // User & Profile helpers
  getProfile(id) {
    if (!id) return null;
    return this.data.profiles.find(p => p.id === id) || null;
  }

  getProfileByEmail(email) {
    if (!email) return null;
    return this.data.profiles.find(p => p.email.toLowerCase() === email.toLowerCase().trim()) || null;
  }

  updateProfile(id, updates) {
    const p = this.getProfile(id);
    if (!p) return null;
    Object.assign(p, updates);
    p.updated_at = new Date().toISOString();
    this.save();
    return p;
  }

  // Doctor helpers
  getDoctors({ specialty, search, available } = {}) {
    let docs = this.data.doctors.map(d => {
      const profile = this.getProfile(d.id) || {};
      return {
        ...d,
        profiles: profile
      };
    });

    if (specialty && specialty !== 'All') {
      docs = docs.filter(d => d.specialty.toLowerCase() === specialty.toLowerCase());
    }
    if (available === 'true') {
      docs = docs.filter(d => d.available);
    }
    if (search) {
      const q = search.toLowerCase();
      docs = docs.filter(d =>
        (d.specialty && d.specialty.toLowerCase().includes(q)) ||
        (d.profiles.full_name && d.profiles.full_name.toLowerCase().includes(q)) ||
        (d.hospital && d.hospital.toLowerCase().includes(q))
      );
    }
    return docs;
  }

  getDoctorById(id) {
    const doc = this.data.doctors.find(d => d.id === id);
    if (!doc) return null;
    const profile = this.getProfile(id) || {};
    return { ...doc, profiles: profile };
  }

  // Appointments
  getAppointments({ userId, role, status } = {}) {
    let list = this.data.appointments.map(a => {
      const patient = this.getProfile(a.patient_id) || {};
      const doctorMeta = this.getDoctorById(a.doctor_id) || {};
      return {
        ...a,
        patient,
        doctor: doctorMeta
      };
    });

    if (role === 'Patient' || userId === 'mock-patient-id') {
      list = list.filter(a => a.patient_id === userId);
    } else if (role === 'Doctor' || userId === 'mock-doctor-id') {
      list = list.filter(a => a.doctor_id === userId);
    }

    if (status) {
      list = list.filter(a => a.status === status);
    }

    return list.sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
  }

  addAppointment(data) {
    const newApt = {
      id: `apt-${Date.now().toString(36)}`,
      patient_id: data.patient_id,
      doctor_id: data.doctor_id,
      scheduled_at: data.scheduled_at || new Date(Date.now() + 86400000).toISOString(),
      duration_min: data.duration_min || 30,
      type: data.type || 'In-Person',
      status: 'upcoming',
      reason: data.reason || 'Routine Health Consultation',
      notes: data.notes || '',
      location: data.type === 'Online' ? 'Virtual Consultation Room' : 'Medcare Main Hospital',
      meeting_link: data.type === 'Online' ? `https://meet.medcare.com/apt-${Date.now().toString(36)}` : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.appointments.unshift(newApt);
    this.save();
    return this.getAppointments().find(a => a.id === newApt.id);
  }

  updateAppointment(id, updates) {
    const apt = this.data.appointments.find(a => a.id === id);
    if (!apt) return null;
    Object.assign(apt, updates, { updated_at: new Date().toISOString() });
    this.save();
    return apt;
  }

  // Prescriptions
  getPrescriptions({ userId, role } = {}) {
    let list = this.data.prescriptions.map(p => {
      const patient = this.getProfile(p.patient_id) || {};
      const doctor = this.getDoctorById(p.doctor_id) || {};
      return {
        ...p,
        patient,
        doctor
      };
    });

    if (role === 'Patient' || userId === 'mock-patient-id') {
      list = list.filter(p => p.patient_id === userId);
    } else if (role === 'Doctor' || userId === 'mock-doctor-id') {
      list = list.filter(p => p.doctor_id === userId);
    } else if (role === 'Family') {
      const linked = this.data.family_links.filter(f => f.family_id === userId && f.status === 'active').map(f => f.patient_id);
      list = list.filter(p => linked.includes(p.patient_id));
    }

    return list.sort((a, b) => new Date(b.issued_at) - new Date(a.issued_at));
  }

  // Reports
  getReports({ userId, role, patientId } = {}) {
    let list = this.data.reports.map(r => {
      const patient = this.getProfile(r.patient_id) || {};
      const docMeta = this.getDoctorById(r.doctor_id) || {};
      return {
        ...r,
        patient,
        doctor: { id: docMeta.id, profiles: docMeta.profiles || {} }
      };
    });

    if (patientId) {
      list = list.filter(r => r.patient_id === patientId);
    } else if (role === 'Patient' || userId === 'mock-patient-id') {
      list = list.filter(r => r.patient_id === userId);
    } else if (role === 'Family') {
      const linked = this.data.family_links.filter(f => f.family_id === userId && f.status === 'active').map(f => f.patient_id);
      list = list.filter(r => linked.includes(r.patient_id));
    }

    return list.sort((a, b) => new Date(b.report_date) - new Date(a.report_date));
  }

  addReport(data) {
    const newReport = {
      id: `rep-${Date.now().toString(36)}`,
      patient_id: data.patient_id,
      doctor_id: data.doctor_id || 'mock-doctor-id',
      title: data.title || 'Diagnostic Report',
      type: data.type || 'Lab Result',
      status: 'Final',
      file_url: data.file_url || '',
      notes: data.notes || '',
      results: data.results || [],
      report_date: data.report_date || new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString()
    };
    this.data.reports.unshift(newReport);
    this.save();
    return newReport;
  }

  deleteReport(id) {
    const idx = this.data.reports.findIndex(r => r.id === id);
    if (idx !== -1) {
      this.data.reports.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  }

  // Emergencies
  getEmergencies({ userId, role } = {}) {
    let list = this.data.emergencies.map(e => {
      const patient = this.getProfile(e.patient_id) || null;
      const driver = e.driver_id ? this.getProfile(e.driver_id) : null;
      return {
        ...e,
        patient,
        driver
      };
    });

    if (role === 'Patient' && userId) {
      list = list.filter(e => e.patient_id === userId);
    } else if (role === 'Ambulance Driver' && userId) {
      list = list.filter(e => !e.driver_id || e.driver_id === userId);
    }

    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  addEmergency(data) {
    const status = data.status || (data.driver_id ? 'dispatched' : 'pending');
    const newEmerg = {
      id: `sos-${Date.now().toString(36)}`,
      patient_id: data.patient_id,
      driver_id: data.driver_id !== undefined ? data.driver_id : (status === 'pending' ? null : 'mock-driver-id'),
      latitude: data.latitude || 13.0827,
      longitude: data.longitude || 80.2707,
      address: data.address || 'Emergency Location, Chennai',
      type: data.type || 'Medical Emergency',
      priority: data.priority || 'P1',
      status,
      notes: typeof data.notes === 'string' ? data.notes : JSON.stringify(data.notes || {}),
      eta_minutes: status === 'pending' ? null : (data.eta_minutes || 5),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.emergencies.unshift(newEmerg);
    this.save();
    return {
      ...newEmerg,
      patient: this.getProfile(newEmerg.patient_id) || null,
      driver: newEmerg.driver_id ? this.getProfile(newEmerg.driver_id) : null
    };
  }

  updateEmergency(id, updates) {
    const em = this.data.emergencies.find(e => e.id === id);
    if (!em) return null;
    Object.assign(em, updates, { updated_at: new Date().toISOString() });
    this.save();
    return {
      ...em,
      patient: this.getProfile(em.patient_id) || null,
      driver: em.driver_id ? this.getProfile(em.driver_id) : null
    };
  }

  // Messages
  getMessages(userId) {
    return this.data.messages
      .filter(m => !userId || m.sender_id === userId || m.receiver_id === userId)
      .map(m => ({
        ...m,
        sender: this.getProfile(m.sender_id) || { full_name: 'User', avatar_url: '' },
        receiver: this.getProfile(m.receiver_id) || { full_name: 'User', avatar_url: '' }
      }))
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }

  addMessage(data) {
    const newMsg = {
      id: `msg-${Date.now().toString(36)}`,
      sender_id: data.sender_id,
      receiver_id: data.receiver_id,
      content: data.content,
      created_at: new Date().toISOString()
    };
    this.data.messages.push(newMsg);
    this.save();
    return {
      ...newMsg,
      sender: this.getProfile(newMsg.sender_id) || {},
      receiver: this.getProfile(newMsg.receiver_id) || {}
    };
  }

  // Nurse Tasks
  getNurseTasks(nurseId) {
    return this.data.nurse_tasks
      .filter(t => !nurseId || t.nurse_id === nurseId)
      .map(t => ({
        ...t,
        patient: this.getProfile(t.patient_id) || {}
      }));
  }

  updateNurseTask(id, updates) {
    const t = this.data.nurse_tasks.find(x => x.id === id);
    if (!t) return null;
    Object.assign(t, updates);
    if (updates.status === 'done' && !t.completed_at) {
      t.completed_at = new Date().toISOString();
    }
    this.save();
    return t;
  }

  addNurseTask(data) {
    const newTask = {
      id: `nt-${Date.now().toString(36)}`,
      nurse_id: data.nurse_id || 'mock-nurse-id',
      patient_id: data.patient_id,
      task: data.task,
      ward: data.ward || 'General Ward',
      priority: data.priority || 'normal',
      status: 'pending',
      scheduled_at: data.scheduled_at || new Date().toISOString(),
      completed_at: null,
      created_at: new Date().toISOString()
    };
    this.data.nurse_tasks.unshift(newTask);
    this.save();
    return newTask;
  }

  getAssignedNurseForPatient(patientId) {
    const tasks = this.data.nurse_tasks.filter(t => t.patient_id === patientId);
    const nursesMap = {};
    tasks.forEach(t => {
      const nurseProfile = this.getProfile(t.nurse_id);
      if (nurseProfile && !nursesMap[t.nurse_id]) {
        nursesMap[t.nurse_id] = {
          profile: nurseProfile,
          ward: t.ward || 'General Ward',
          tasks: []
        };
      }
      if (nursesMap[t.nurse_id]) {
        nursesMap[t.nurse_id].tasks.push(t);
      }
    });

    const patientVitals = this.getVitals(patientId);

    return {
      assigned: Object.values(nursesMap),
      vitals: patientVitals
    };
  }

  // Vitals (with nurse profile populated!)
  getVitals(patientId) {
    return this.data.vitals
      .filter(v => !patientId || v.patient_id === patientId)
      .map(v => ({
        ...v,
        nurse: this.getProfile(v.nurse_id) || { full_name: 'Nursing Staff' }
      }))
      .sort((a, b) => new Date(b.recorded_at) - new Date(a.recorded_at));
  }

  addVitals(data) {
    const newVit = {
      id: `vit-${Date.now().toString(36)}`,
      patient_id: data.patient_id,
      nurse_id: data.nurse_id || 'mock-nurse-id',
      bp_systolic: parseInt(data.bp_systolic, 10) || 120,
      bp_diastolic: parseInt(data.bp_diastolic, 10) || 80,
      pulse: parseInt(data.pulse, 10) || 72,
      temperature: parseFloat(data.temperature) || 98.6,
      spo2: parseInt(data.spo2, 10) || 99,
      weight: parseFloat(data.weight) || 68.0,
      height: parseFloat(data.height) || 168,
      notes: data.notes || '',
      recorded_at: new Date().toISOString()
    };
    this.data.vitals.unshift(newVit);
    this.save();
    return {
      ...newVit,
      nurse: this.getProfile(newVit.nurse_id) || { full_name: 'Nursing Staff' }
    };
  }

  // Notifications
  getNotifications(userId) {
    return this.data.notifications
      .filter(n => !userId || n.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  addNotification(data) {
    const notif = {
      id: `notif-${Date.now().toString(36)}`,
      user_id: data.user_id,
      title: data.title || 'Notification',
      message: data.message || '',
      type: data.type || 'info',
      metadata: data.metadata || null,
      read: false,
      created_at: new Date().toISOString()
    };
    this.data.notifications.unshift(notif);
    this.save();
    return notif;
  }

  markNotificationRead(id, userId) {
    const notif = this.data.notifications.find(n => n.id === id && (!userId || n.user_id === userId));
    if (notif) {
      notif.read = true;
      this.save();
      return true;
    }
    return false;
  }

  markAllNotificationsRead(userId) {
    this.data.notifications.forEach(n => {
      if (!userId || n.user_id === userId) n.read = true;
    });
    this.save();
  }

  // Pregnancy
  getPregnancyRegistration(patientId) {
    return this.data.pregnancy_registrations[patientId] || null;
  }

  setPregnancyRegistration(patientId, regData) {
    const reg = {
      id: patientId,
      ...regData,
      updated_at: new Date().toISOString()
    };
    this.data.pregnancy_registrations[patientId] = reg;
    this.save();
    return reg;
  }

  getPregnancyLogs(patientId) {
    return (this.data.pregnancy_logs[patientId] || []).sort((a, b) => a.week_no - b.week_no);
  }

  addPregnancyLog(patientId, logData) {
    if (!this.data.pregnancy_logs[patientId]) {
      this.data.pregnancy_logs[patientId] = [];
    }
    const newLog = {
      id: `plog-${Date.now().toString(36)}`,
      patient_id: patientId,
      week_no: parseInt(logData.week_no, 10) || 28,
      symptoms: logData.symptoms || [],
      weight: parseFloat(logData.weight) || null,
      bp_systolic: parseInt(logData.bp_systolic, 10) || null,
      bp_diastolic: parseInt(logData.bp_diastolic, 10) || null,
      sugar_level: parseFloat(logData.sugar_level) || null,
      mood: logData.mood || 'Good',
      notes: logData.notes || '',
      baby_kick_count: parseInt(logData.baby_kick_count, 10) || 0,
      recorded_at: new Date().toISOString()
    };
    this.data.pregnancy_logs[patientId].push(newLog);
    this.save();
    return newLog;
  }

  getPregnancyReminders(patientId) {
    return this.data.pregnancy_reminders[patientId] || [];
  }

  addPregnancyReminder(patientId, remData) {
    if (!this.data.pregnancy_reminders[patientId]) {
      this.data.pregnancy_reminders[patientId] = [];
    }
    const newRem = {
      id: `prem-${Date.now().toString(36)}`,
      patient_id: patientId,
      medicine_name: remData.medicine_name,
      dosage: remData.dosage,
      frequency: remData.frequency,
      time: remData.time,
      notifications_enabled: remData.notifications_enabled !== false,
      completed_dates: [],
      created_at: new Date().toISOString()
    };
    this.data.pregnancy_reminders[patientId].push(newRem);
    this.save();
    return newRem;
  }

  deletePregnancyReminder(patientId, reminderId) {
    const list = this.data.pregnancy_reminders[patientId];
    if (list) {
      const idx = list.findIndex(r => r.id === reminderId);
      if (idx !== -1) {
        list.splice(idx, 1);
        this.save();
        return true;
      }
    }
    return false;
  }

  getPregnancyRoomBookings(patientId) {
    return this.data.pregnancy_room_bookings[patientId] || [];
  }

  addPregnancyRoomBooking(patientId, bookingData) {
    if (!this.data.pregnancy_room_bookings[patientId]) {
      this.data.pregnancy_room_bookings[patientId] = [];
    }
    const newBooking = {
      id: `proom-${Date.now().toString(36)}`,
      patient_id: patientId,
      room_type: bookingData.room_type || 'Deluxe Serenity Suite',
      booking_date: bookingData.booking_date || offsetDate(30).toISOString().split('T')[0],
      status: 'confirmed',
      created_at: new Date().toISOString()
    };
    this.data.pregnancy_room_bookings[patientId].push(newBooking);
    this.save();
    return newBooking;
  }

  // Admin Stats
  getAdminStats() {
    return {
      total_users: this.data.profiles.length + 1408,
      doctors: this.data.profiles.filter(p => p.role === 'Doctor').length + 40,
      nurses: this.data.profiles.filter(p => p.role === 'Nurse').length + 88,
      drivers: this.data.profiles.filter(p => p.role === 'Ambulance Driver').length + 11,
      appointments: this.data.appointments.length + 3826,
      emergencies: this.data.emergencies.length,
      appointments_chart: [
        { day: 'Mon', v: 48 },
        { day: 'Tue', v: 62 },
        { day: 'Wed', v: 55 },
        { day: 'Thu', v: 71 },
        { day: 'Fri', v: 68 },
        { day: 'Sat', v: 42 },
        { day: 'Sun', v: 28 }
      ]
    };
  }

  // Complaints (matching AdminComplaints.jsx shape: message, patient, target, target_role, resolution_notes)
  getComplaints() {
    return this.data.complaints.map(c => {
      const patient = this.getProfile(c.patient_id || c.user_id) || { full_name: 'Patient' };
      const target = c.target_id ? this.getProfile(c.target_id) : null;
      return {
        ...c,
        message: c.message || c.description || c.subject || '',
        patient,
        user: patient,
        target: target || { full_name: c.target_role || 'Hospital Department' },
        target_role: c.target_role || c.category || 'General',
        resolution_notes: c.resolution_notes || c.admin_notes || ''
      };
    });
  }

  resolveComplaint(id, resolutionNotes = '') {
    const c = this.data.complaints.find(x => x.id === id);
    if (c) {
      c.status = 'resolved';
      if (resolutionNotes) {
        c.resolution_notes = resolutionNotes;
        c.admin_notes = resolutionNotes;
      }
      c.updated_at = new Date().toISOString();
      this.save();
      return c;
    }
    return null;
  }
}

const mockDb = new MockDatabase();

module.exports = mockDb;
