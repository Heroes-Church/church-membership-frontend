import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import GuestRegister from './pages/GuestRegister';
import VerifyOtp from './pages/VerifyOtp';
import VisitorActivation from './pages/VisitorActivation';
import VisitorLinkRequests from './pages/VisitorLinkRequests';
import ChurchSettings from './pages/ChurchSettings';
import MemberDirectory from './pages/MemberDirectory';
import AdminMembers from './pages/AdminMembers';
import MinistryManagement from './pages/MinistryManagement';
import AuditTrail from './pages/AuditTrail';
import AccessManagement from './pages/AccessManagement';
import DashboardLayout from './components/layout/DashboardLayout';
import DigitalChurchId from './pages/DigitalChurchId';
import MemberProfile from './pages/MemberProfile';
import SignupFeatures from './pages/SignupFeatures';
import RegistrationInterests from './pages/RegistrationInterests';
import { PageSkeleton } from './components/common/PageLayout';
import ToastViewport from './components/common/ToastViewport';

const AttendanceKiosk = lazy(() => import('./pages/AttendanceKiosk'));
const AdminAttendance = lazy(() => import('./pages/AdminAttendance'));
const PublicAttendanceCheckIn = lazy(() => import('./pages/PublicAttendanceCheckIn'));
const ReportsAnalytics = lazy(() => import('./pages/ReportsAnalytics'));
const MyMinistries = lazy(() => import('./pages/MyMinistries'));
const MyLighthouse = lazy(() => import('./pages/MyLighthouse'));
const LighthouseManagement = lazy(() => import('./pages/LighthouseManagement'));
const Inbox = lazy(() => import('./pages/Inbox'));

function App() {
  return (
    <Router>
      <ToastViewport />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup/features/:registrationType" element={<SignupFeatures />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/guest" element={<GuestRegister />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/onboarding/interests" element={<RegistrationInterests />} />
        <Route path="/activate-visitor" element={<VisitorActivation />} />
        <Route path="/c/:token" element={<Suspense fallback={<PageSkeleton label="Loading attendance check-in" variant="form" />}><PublicAttendanceCheckIn /></Suspense>} />
        <Route path="/r/:token" element={<Suspense fallback={<PageSkeleton label="Loading attendance check-in" variant="form" />}><PublicAttendanceCheckIn /></Suspense>} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/inbox" element={
            <Suspense fallback={<PageSkeleton label="Loading Inbox" variant="content" />}>
              <Inbox />
            </Suspense>
          } />
          <Route path="/church-id" element={<DigitalChurchId />} />
          <Route path="/profile" element={<MemberProfile />} />
          <Route path="/my-ministries" element={
            <Suspense fallback={<PageSkeleton label="Loading My Ministries" variant="content" />}>
              <MyMinistries />
            </Suspense>
          } />
          <Route path="/my-lighthouse" element={
            <Suspense fallback={<PageSkeleton label="Loading My Lighthouse" variant="content" />}>
              <MyLighthouse />
            </Suspense>
          } />
          <Route path="/account/link-requests" element={<VisitorLinkRequests />} />
          <Route path="/settings" element={<ChurchSettings />} />
          <Route path="/members" element={<MemberDirectory />} />
          <Route path="/admin/members" element={<AdminMembers />} />
          <Route path="/admin/ministries/:ministryId?" element={<MinistryManagement />} />
          <Route path="/admin/lighthouses/:lighthouseId?" element={
            <Suspense fallback={<PageSkeleton label="Loading Lighthouse management" variant="table" />}>
              <LighthouseManagement />
            </Suspense>
          } />
          <Route path="/admin/attendance" element={<Suspense fallback={<PageSkeleton label="Loading attendance" variant="table" />}><AdminAttendance /></Suspense>} />
          <Route path="/admin/attendance/kiosk" element={
            <Suspense fallback={<PageSkeleton label="Loading attendance kiosk" variant="form" />}>
              <AttendanceKiosk />
            </Suspense>
          } />
          <Route path="/admin/audit-logs" element={<AuditTrail />} />
          <Route path="/admin/reports" element={
            <Suspense fallback={<PageSkeleton label="Loading reports and analytics" variant="dashboard" />}>
              <ReportsAnalytics />
            </Suspense>
          } />
          <Route path="/admin/access" element={<AccessManagement />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
