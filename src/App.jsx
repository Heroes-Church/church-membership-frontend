import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import GuestRegister from './pages/GuestRegister';
import VerifyOtp from './pages/VerifyOtp';
import ChurchSettings from './pages/ChurchSettings';
import MemberDirectory from './pages/MemberDirectory';
import AdminMembers from './pages/AdminMembers';
import AuditTrail from './pages/AuditTrail';
import AccessManagement from './pages/AccessManagement';
import AdminAttendance from './pages/AdminAttendance';
import DashboardLayout from './components/layout/DashboardLayout';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/guest" element={<GuestRegister />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings" element={<ChurchSettings />} />
          <Route path="/members" element={<MemberDirectory />} />
          <Route path="/admin/members" element={<AdminMembers />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/audit-logs" element={<AuditTrail />} />
          <Route path="/admin/access" element={<AccessManagement />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
