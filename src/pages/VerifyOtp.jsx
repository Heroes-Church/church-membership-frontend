import { setToken } from '../services/api';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import RegistrationLayout from '../components/layout/RegistrationLayout';
import {
  guestRegistrationSteps,
  memberRegistrationSteps,
} from '../components/registration/registrationSteps';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const inputRefs = useRef([]);
  const email = location.state?.email || '';
  const registrationType =
    location.state?.registrationType === 'guest' ? 'guest' : 'member';
  const steps =
    registrationType === 'guest'
      ? guestRegistrationSteps
      : memberRegistrationSteps;
  const [otp, setOtp] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!email) {
      navigate('/register', { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setResendCooldown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const updateOtpAt = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const nextOtp = otp.padEnd(6, ' ').split('');
    nextOtp[index] = digit || ' ';
    setOtp(nextOtp.join('').trimEnd());

    if (digit && index < inputRefs.current.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    const pastedDigits = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);

    if (!pastedDigits) {
      return;
    }

    event.preventDefault();
    setOtp(pastedDigits);
    inputRefs.current[Math.min(pastedDigits.length, 5)]?.focus();
  };

  const handleKeyDown = (event, index) => {
    if (
      event.key === 'Backspace' &&
      !otp[index] &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    const verificationCode = otp.replace(/\s/g, '');
    if (verificationCode.length !== 6) {
      setErrorMessage('Enter the complete 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email: email.trim(), otp: verificationCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('Retry-After'));
          const waitMessage = retryAfter
            ? `Please try again in ${Math.ceil(retryAfter / 60)} minute(s).`
            : 'Please wait before trying again.';
          throw new Error(`Too many verification attempts. ${waitMessage}`);
        }

        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(
          validationMessage || data.message || 'The verification code is invalid.'
        );
      }

      if (!data.token) {
        throw new Error('The server response did not include a sign-in token.');
      }

      setToken(data.token);
      navigate(`/onboarding/interests?type=${registrationType}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not connect to the server. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setIsResending(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/resend-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('Retry-After'));
          setResendCooldown(Math.max(retryAfter, 60));
          const waitMessage = retryAfter
            ? `Please try again in ${Math.ceil(retryAfter / 60)} minute(s).`
            : 'Please wait before trying again.';
          throw new Error(`Too many code requests. ${waitMessage}`);
        }

        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(
          validationMessage || data.message || 'Could not resend the code.'
        );
      }

      setOtp('');
      inputRefs.current[0]?.focus();
      setResendCooldown(60);
      setStatusMessage(
        'If your account exists and is not verified, a new code has been sent.'
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not connect to the server. Please try again.'
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <RegistrationLayout
      activeStep={steps.length - 1}
      steps={steps}
      showMemberSignupLink={registrationType === 'guest'}
    >
      <div className="mx-auto w-full max-w-xl">
        <header className="mb-10 text-center">
          <h1 className="mb-1 text-2xl font-semibold text-gray-900 sm:text-3xl">
            Verify Code
          </h1>
          <p className="text-sm text-gray-500">
            Please enter the code we just sent to email
          </p>
          <p className="font-medium text-heroes-green">{email}</p>
        </header>

        <form onSubmit={handleVerify}>
          <div
            className="flex w-full flex-wrap gap-2 sm:gap-4"
            aria-label="6-digit verification code"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputRefs.current[index] = element;
                }}
                aria-label={`Verification digit ${index + 1}`}
                className="h-14 min-w-0 flex-1 rounded-md border border-heroes-green/40 bg-gray-50 text-center text-2xl font-medium text-gray-800 focus:border-heroes-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-heroes-green/20 sm:h-16"
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                pattern="[0-9]*"
                maxLength={1}
                value={otp[index] || ''}
                onChange={(event) => updateOtpAt(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onPaste={handlePaste}
                required
              />
            ))}
          </div>

          <div className="mt-8 text-center text-xs text-gray-600">
            <p>Did not receive OTP?</p>
            <button
              type="button"
              className="font-semibold text-gray-700 underline decoration-gray-400 underline-offset-2 hover:text-heroes-green disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleResend}
              disabled={
                isResending ||
                isSubmitting ||
                resendCooldown > 0 ||
                !email.trim()
              }
              aria-busy={isResending}
            >
              {isResending ? (
                <>
                  <Spinner />
                  <span className="sr-only">Sending code</span>
                </>
              ) : resendCooldown > 0 ? (
                `Resend code in ${resendCooldown}s`
              ) : (
                'Resend code'
              )}
            </button>
          </div>

          {errorMessage && (
            <p className="mt-5 text-center text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          {statusMessage && (
            <p className="mt-5 text-center text-sm text-emerald-800" role="status">
              {statusMessage}
            </p>
          )}

          <div className="mt-12 flex items-center justify-between gap-4">
            <div className="w-32">
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={isSubmitting}
              >
                ← Back
              </Button>
            </div>
            <div className="w-40 sm:w-52">
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || otp.replace(/\s/g, '').length !== 6}
                isLoading={isSubmitting}
                loadingLabel="Verifying account"
              >
                Create Account →
              </Button>
            </div>
          </div>
        </form>
      </div>
    </RegistrationLayout>
  );
};

export default VerifyOtp;
