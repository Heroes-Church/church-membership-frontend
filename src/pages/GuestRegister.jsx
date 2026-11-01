import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

const GuestRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(validationMessage || data.message || 'Hindi nagtagumpay ang registration.');
      }

      navigate('/verify-otp', { state: { email: formData.email } });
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
      <div className="w-full max-w-lg rounded-xl border border-gray-100 bg-white p-8 shadow-md">
        <h1 className="mb-2 text-2xl font-bold text-heroes-green">
          Guest / First-time Goer
        </h1>
        <p className="mb-8 text-sm text-gray-500">
          Name, email, at password lang ang kailangan. Ive-verify ang email gamit ang OTP.
        </p>

        <form onSubmit={handleRegister}>
          <Input
            label="Name"
            type="text"
            placeholder="Juan Dela Cruz"
            value={formData.name}
            onChange={updateField('name')}
            required
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="juan@example.com"
            value={formData.email}
            onChange={updateField('email')}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={updateField('password')}
            required
          />

          {errorMessage && (
            <p className="mb-4 text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Guest Account'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Button variant="outline" onClick={() => navigate('/')}>
            Back to sign in
          </Button>
          <button
            className="mt-5 text-sm font-semibold text-emerald-700"
            onClick={() => navigate('/register')}
          >
            Already a church member? Create Member Account
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuestRegister;
