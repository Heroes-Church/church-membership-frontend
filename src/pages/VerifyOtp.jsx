import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVerify = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(validationMessage || data.message || 'Hindi valid ang verification code.');
      }

      if (!data.token) {
        throw new Error('Walang authentication token sa server response.');
      }

      localStorage.setItem('token', data.token);
      navigate('/dashboard');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Hindi makakonekta sa server. Subukan ulit.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6 font-sans">
      <div className="w-full max-w-md rounded-xl border border-gray-100 bg-white p-8 shadow-md">
        <h1 className="mb-2 text-2xl font-bold text-heroes-green">
          Verify your email
        </h1>
        <p className="mb-6 text-sm text-gray-500">
          Ilagay ang 6-digit code na ipinadala sa email mo. Sa local development,
          tingnan ang backend log file para sa code.
        </p>

        <form onSubmit={handleVerify}>
          <Input
            label="Email Address"
            type="email"
            placeholder="juan@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Input
            label="6-digit verification code"
            type="text"
            placeholder="123456"
            value={otp}
            onChange={(event) => setOtp(event.target.value)}
            required
          />

          {errorMessage && (
            <p className="mb-4 text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Verifying...' : 'Verify Email'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default VerifyOtp;