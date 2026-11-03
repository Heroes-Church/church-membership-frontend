import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import GuestRegister from './pages/GuestRegister';
import VerifyOtp from './pages/VerifyOtp';
import ChurchSettings from './pages/ChurchSettings';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/guest" element={<GuestRegister />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/settings" element={<ChurchSettings />} />
      </Routes>
    </Router>
  );
}

export default App;