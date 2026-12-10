import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';

// Auth Pages
import LoginPage from '../pages/auth/LoginPage';

// Patient Pages
import PatientDashboard from '../pages/patient/PatientDashboard';
import FindDoctors from '../pages/patient/FindDoctors';
import Appointments from '../pages/patient/Appointments';
import EmergencySOS from '../pages/patient/EmergencySOS';
import Prescriptions from '../pages/patient/Prescriptions';
import MedicalReports from '../pages/patient/MedicalReports';
import NurseAssigned from '../pages/patient/NurseAssigned';
import BookAmbulance from '../pages/patient/BookAmbulance';
import PregnancyCare from '../pages/patient/PregnancyCare';
import Messages from '../pages/Messages';
import Profile from '../pages/Profile';

// Dashboards
import DoctorDashboard from '../pages/doctor/DoctorDashboard';
import DoctorPatients from '../pages/doctor/DoctorPatients';
import DoctorSchedule from '../pages/doctor/DoctorSchedule';
import DoctorReports from '../pages/doctor/DoctorReports';
import DoctorNurses from '../pages/doctor/DoctorNurses';
import NurseDashboard from '../pages/nurse/NurseDashboard';
import NursePatients from '../pages/nurse/NursePatients';
import NurseAttendance from '../pages/nurse/NurseAttendance';
import DriverDashboard from '../pages/driver/DriverDashboard';
import DriverRequests from '../pages/driver/DriverRequests';
import AmbulanceBookings from '../pages/driver/AmbulanceBookings';
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageUsers from '../pages/admin/ManageUsers';
import ManageDoctors from '../pages/admin/ManageDoctors';
import AdminEmergencies from '../pages/admin/AdminEmergencies';
import AdminComplaints from '../pages/admin/AdminComplaints';
import AdminAssignNurses from '../pages/admin/AdminAssignNurses';
import FamilyDashboard from '../pages/family/FamilyDashboard';
import MyPatients from '../pages/family/MyPatients';
import FamilyPrescriptions from '../pages/family/FamilyPrescriptions';
import ScanForMedPage from '../pages/scanForMed/ScanForMedPage';

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, role } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Redirect to their respective dashboard if they try to access unauthorized role route
    switch(role) {
      case 'Patient': return <Navigate to="/dashboard" replace />;
      case 'Doctor': return <Navigate to="/doctor/dashboard" replace />;
      case 'Nurse': return <Navigate to="/nurse/dashboard" replace />;
      case 'Ambulance Driver': return <Navigate to="/driver/dashboard" replace />;
      case 'Admin': return <Navigate to="/admin/dashboard" replace />;
      case 'Family': return <Navigate to="/family/dashboard" replace />;
      default: return <Navigate to="/login" replace />;
    }
  }

  return children;
};

// Placeholder Component for unbuilt pages
const PlaceholderPage = ({ title }) => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
      <span className="text-3xl">🚧</span>
    </div>
    <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">{title}</h2>
    <p className="text-slate-500 dark:text-slate-400 max-w-md">
      This module is currently under development. Check back soon!
    </p>
  </div>
);

const AppRouter = () => {
  const { isAuthenticated, role } = useAuthStore();

  return (
    <BrowserRouter>
      <Routes>
        {/* Redirect root based on auth status */}
        <Route 
          path="/" 
          element={
            isAuthenticated ? (
              <Navigate to={
                role === 'Doctor' ? '/doctor/dashboard' :
                role === 'Nurse' ? '/nurse/dashboard' :
                role === 'Ambulance Driver' ? '/driver/dashboard' :
                role === 'Admin' ? '/admin/dashboard' : 
                role === 'Family' ? '/family/dashboard' : '/dashboard'
              } replace />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<PlaceholderPage title="Register" />} />
          <Route path="/forgot-password" element={<PlaceholderPage title="Forgot Password" />} />
        </Route>

        {/* Scan for Med (MediVerse) standalone route */}
        <Route path="/scan-for-med" element={<ScanForMedPage />} />

        {/* Patient Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Patient']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<PatientDashboard />} />
          <Route path="/patient/dashboard" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard/find-doctors" element={<FindDoctors />} />
          <Route path="/dashboard/appointments" element={<Appointments />} />
          <Route path="/dashboard/emergency" element={<EmergencySOS />} />
          <Route path="/dashboard/prescriptions" element={<Prescriptions />} />
          <Route path="/dashboard/reports" element={<MedicalReports />} />
          <Route path="/dashboard/nurse" element={<NurseAssigned />} />
          <Route path="/dashboard/book-ambulance" element={<BookAmbulance />} />
          <Route path="/dashboard/pregnancy" element={<PregnancyCare />} />
          <Route path="/dashboard/messages" element={<Messages />} />
          <Route path="/dashboard/profile" element={<Profile />} />
        </Route>

        {/* Doctor Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Doctor']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
          <Route path="/doctor/patients" element={<DoctorPatients />} />
          <Route path="/doctor/nurses" element={<DoctorNurses />} />
          <Route path="/doctor/schedule" element={<DoctorSchedule />} />
          <Route path="/doctor/messages" element={<Messages />} />
          <Route path="/doctor/reports" element={<DoctorReports />} />
          <Route path="/doctor/profile" element={<Profile />} />
        </Route>

        {/* Nurse Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Nurse']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/nurse/dashboard" element={<NurseDashboard />} />
          <Route path="/nurse/patients" element={<NursePatients />} />
          <Route path="/nurse/attendance" element={<NurseAttendance />} />
          <Route path="/nurse/profile" element={<Profile />} />
        </Route>

        {/* Driver Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Ambulance Driver']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/driver/dashboard" element={<DriverDashboard />} />
          <Route path="/driver/requests" element={<DriverRequests />} />
          <Route path="/driver/bookings" element={<AmbulanceBookings />} />
          <Route path="/driver/profile" element={<Profile />} />
        </Route>

        {/* Family Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Family']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/family/dashboard" element={<FamilyDashboard />} />
          <Route path="/family/members" element={<MyPatients />} />
          <Route path="/family/prescriptions" element={<FamilyPrescriptions />} />
          <Route path="/family/reports" element={<MedicalReports />} />
          <Route path="/family/pregnancy" element={<PregnancyCare />} />
          <Route path="/family/pregnancy/:patient_id" element={<PregnancyCare />} />
          <Route path="/family/messages" element={<Messages />} />
          <Route path="/family/profile" element={<Profile />} />
        </Route>

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Admin']}><DashboardLayout /></ProtectedRoute>}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<ManageUsers />} />
          <Route path="/admin/doctors" element={<ManageDoctors />} />
          <Route path="/admin/emergencies" element={<AdminEmergencies />} />
          <Route path="/admin/complaints" element={<AdminComplaints />} />
          <Route path="/admin/assign-nurse" element={<AdminAssignNurses />} />
          <Route path="/admin/profile" element={<Profile />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
