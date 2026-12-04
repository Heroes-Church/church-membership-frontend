import { setToken } from '../services/api';
import { useState } from 'react';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';

const Login = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');
    setIsSubmitting(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(validationMessage || data.message || 'Login failed.');
      }

      if (!data.token) {
        throw new Error('The server response did not include an authentication token.');
      }

      setToken(data.token);
      navigate('/dashboard');
    } catch (error) {
      console.error('Login error:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Check your connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <form onSubmit={handleLogin}>
        <Input
          label="Email Address"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type={isPasswordVisible ? 'text' : 'password'}
          placeholder="Minimum of 8 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          rightAdornment={
            <button
              type="button"
              className="rounded p-1 text-gray-500 hover:text-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-heroes-green"
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={isPasswordVisible}
            >
              {isPasswordVisible ? (
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.6 4.3 9.5 6-.4.8-1.2 1.8-2.2 2.8M6.2 6.2C3.9 7.6 2.8 9.6 2.5 11c.9 1.7 4.3 6 9.5 6 1 0 1.9-.2 2.7-.5" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                </svg>
              )}
            </button>
          }
        />

        <div className="-mt-2 mb-5 flex justify-end">
          <button
            type="button"
            className="text-xs text-gray-500 underline decoration-gray-300 underline-offset-2 hover:text-heroes-green"
            onClick={() =>
              setInfoMessage(
                'Password reset is not available yet. Please contact your church administrator.'
              )
            }
          >
            Forgot password?
          </button>
        </div>

        {state?.logoutUnconfirmed && (
          <p className="mb-4 text-sm text-gray-600" role="status">
            This browser was signed out. The server could not confirm logout.
          </p>
        )}

        {infoMessage && (
          <p className="mb-4 text-sm text-gray-600" role="status">
            {infoMessage}
          </p>
        )}

        {errorMessage && (
          <p className="mb-4 text-sm text-red-600" role="alert">
            {errorMessage}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          isLoading={isSubmitting}
          loadingLabel="Signing in"
        >
          Sign in
        </Button>
      </form>

      <div className="mt-5 text-center">
        <button
          type="button"
          className="text-sm font-medium text-gray-800 underline decoration-gray-400 underline-offset-2 hover:text-heroes-green"
          onClick={() => navigate('/register/guest')}
        >
          I am a guest / first-time attendee
        </button>
      </div>

      <div className="mt-10">
        <Button variant="outline" onClick={() => navigate('/register')}>
          Create New Member Account
        </Button>
      </div>
      <p className="mt-4 text-center text-sm"><Link className="text-emerald-800 underline" to="/activate-visitor">Activate Visitor Account</Link></p>

      <p className="mt-5 text-center text-xs text-gray-400">
        © {new Date().getFullYear()}
      </p>
    </AuthLayout>
  );
};

export default Login;
