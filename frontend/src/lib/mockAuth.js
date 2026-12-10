// Development / Testing Mock Credentials Configuration
export const MOCK_USERS = [
  {
    role: 'Patient',
    email: 'patient@medcare.com',
    password: 'Patient@123',
    user: {
      id: 'mock-patient-id',
      email: 'patient@medcare.com',
      full_name: 'Alex Patient',
      role: 'Patient',
      user_metadata: { full_name: 'Alex Patient', role: 'Patient' }
    },
    profile: {
      id: 'mock-patient-id',
      email: 'patient@medcare.com',
      full_name: 'Alex Patient',
      role: 'Patient',
      phone: '+91 98765 43210'
    }
  },
  {
    role: 'Family',
    email: 'family@medcare.com',
    password: 'Family@123',
    user: {
      id: 'mock-family-id',
      email: 'family@medcare.com',
      full_name: 'Sarah Family',
      role: 'Family',
      user_metadata: { full_name: 'Sarah Family', role: 'Family' }
    },
    profile: {
      id: 'mock-family-id',
      email: 'family@medcare.com',
      full_name: 'Sarah Family',
      role: 'Family',
      phone: '+91 98765 43211'
    }
  },
  {
    role: 'Doctor',
    email: 'doctor@medcare.com',
    password: 'Doctor@123',
    user: {
      id: 'mock-doctor-id',
      email: 'doctor@medcare.com',
      full_name: 'Dr. John Smith',
      role: 'Doctor',
      user_metadata: { full_name: 'Dr. John Smith', role: 'Doctor', rating: '4.9' }
    },
    profile: {
      id: 'mock-doctor-id',
      email: 'doctor@medcare.com',
      full_name: 'Dr. John Smith',
      role: 'Doctor',
      specialty: 'Cardiologist',
      phone: '+91 98765 43212'
    }
  },
  {
    role: 'Nurse',
    email: 'nurse@medcare.com',
    password: 'Nurse@123',
    user: {
      id: 'mock-nurse-id',
      email: 'nurse@medcare.com',
      full_name: 'Nurse Clara Barton',
      role: 'Nurse',
      user_metadata: { full_name: 'Nurse Clara Barton', role: 'Nurse' }
    },
    profile: {
      id: 'mock-nurse-id',
      email: 'nurse@medcare.com',
      full_name: 'Nurse Clara Barton',
      role: 'Nurse',
      phone: '+91 98765 43213'
    }
  },
  {
    role: 'Ambulance Driver',
    email: 'driver@medcare.com',
    password: 'Driver@123',
    user: {
      id: 'mock-driver-id',
      email: 'driver@medcare.com',
      full_name: 'Michael Driver',
      role: 'Ambulance Driver',
      user_metadata: { full_name: 'Michael Driver', role: 'Ambulance Driver' }
    },
    profile: {
      id: 'mock-driver-id',
      email: 'driver@medcare.com',
      full_name: 'Michael Driver',
      role: 'Ambulance Driver',
      phone: '+91 98765 43214'
    }
  },
  {
    role: 'Admin',
    email: 'admin@medcare.com',
    password: 'Admin@123',
    user: {
      id: 'mock-admin-id',
      email: 'admin@medcare.com',
      full_name: 'System Admin',
      role: 'Admin',
      user_metadata: { full_name: 'System Admin', role: 'Admin' }
    },
    profile: {
      id: 'mock-admin-id',
      email: 'admin@medcare.com',
      full_name: 'System Admin',
      role: 'Admin',
      phone: '+91 98765 43215'
    }
  }
];

export const findMockUserByEmail = (email) => {
  if (!email) return null;
  const cleanEmail = email.toLowerCase().trim();
  return MOCK_USERS.find(u => u.email.toLowerCase() === cleanEmail);
};

export const getDemoCredentialsForRole = (roleId) => {
  if (!roleId) return MOCK_USERS[0];
  const targetRole = (roleId === 'Driver' || roleId === 'Ambulance Driver') ? 'Ambulance Driver' : roleId;
  return MOCK_USERS.find(u => u.role === targetRole || (roleId === 'Driver' && u.role === 'Ambulance Driver')) || MOCK_USERS[0];
};
