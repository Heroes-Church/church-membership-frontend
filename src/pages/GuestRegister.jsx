import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import RegistrationLayout from '../components/layout/RegistrationLayout';
import AccountCreationFields from '../components/registration/AccountCreationFields';
import { guestRegistrationSteps } from '../components/registration/registrationSteps';
import {
  ReviewSection,
  ReviewValue,
} from '../components/registration/RegistrationReview';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const initialForm = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  termsAccepted: false,
};

const GuestRegister = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(initialForm);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] =
    useState(false);

  const updateField = (field) => (event) => {
    const value =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value;

    setFormData((current) => ({ ...current, [field]: value }));
  };

  const goToStep = (nextStep) => {
    setErrorMessage('');
    setStep(nextStep);
  };

  const goToReview = () => {
    setErrorMessage('');

    if (!formData.name.trim() || !formData.email.trim()) {
      setErrorMessage('Enter your name and email address.');
      return;
    }

    if (formData.password.length < 8) {
      setErrorMessage('Your password must be at least 8 characters.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('The passwords do not match.');
      return;
    }

    if (!formData.termsAccepted) {
      setErrorMessage('Please agree to the terms and conditions.');
      return;
    }

    goToStep(1);
  };

  const submitRegistration = async () => {
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          terms_accepted: formData.termsAccepted,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('Retry-After'));
          const waitMessage = retryAfter
            ? `Please try again in ${Math.ceil(retryAfter / 60)} minute(s).`
            : 'Please wait before trying again.';
          throw new Error(`Too many registration attempts. ${waitMessage}`);
        }

        const validationMessage = Object.values(data.errors || {}).flat()[0];
        throw new Error(
          validationMessage ||
            data.message ||
            'Registration could not be completed.'
        );
      }

      navigate('/verify-otp', {
        state: { email: formData.email.trim(), registrationType: 'guest' },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof TypeError
          ? `Unable to reach the API at ${API_BASE_URL}. Start the Laravel server with "php artisan serve" and try again.`
          : error instanceof Error
            ? error.message
            : 'Registration could not be completed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <RegistrationLayout
      activeStep={step}
      steps={guestRegistrationSteps}
      showMemberSignupLink
    >
      <header className="mb-10">
        <h1 className="mb-1 text-2xl font-semibold text-gray-900 sm:text-3xl">
          {guestRegistrationSteps[step]}
        </h1>
        <p className="text-sm text-gray-500">
          {step === 0
            ? 'Create your guest account to get started.'
            : 'Review your information before verifying your email.'}
        </p>
      </header>

      {step === 0 ? (
        <AccountCreationFields
          formData={formData}
          updateField={updateField}
          isPasswordVisible={isPasswordVisible}
          onTogglePassword={() => setIsPasswordVisible((visible) => !visible)}
          isConfirmPasswordVisible={isConfirmPasswordVisible}
          onToggleConfirmPassword={() =>
            setIsConfirmPasswordVisible((visible) => !visible)
          }
          includeName
        />
      ) : (
        <div className="rounded-md border border-gray-200 px-5 sm:px-7">
          <ReviewSection
            title="Account Creation"
            onEdit={() => goToStep(0)}
          >
            <ReviewValue label="Full Name" value={formData.name.trim()} />
            <ReviewValue label="Email Address" value={formData.email.trim()} />
            <ReviewValue label="Password" value="•••••••• (hidden)" />
          </ReviewSection>
          <p className="mb-5 rounded-md bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">
            Your account will be created after you verify your email. It will
            start with the Guest / First-time Goer role.
          </p>
        </div>
      )}

      {errorMessage && (
        <p className="mt-5 text-sm text-red-600" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="mt-10 flex items-center justify-between gap-4">
        <div className="w-32">
          <Button
            variant="outline"
            onClick={() =>
              step === 0 ? navigate('/') : goToStep(0)
            }
            disabled={isSubmitting}
          >
            {step === 0 ? '← Home' : '← Back'}
          </Button>
        </div>

        <div className="w-40 sm:w-52">
          {step === 0 ? (
            <Button variant="primary" onClick={goToReview}>
              Next Step →
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={submitRegistration}
              disabled={isSubmitting}
              isLoading={isSubmitting}
              loadingLabel="Sending registration request"
            >
              Create Account →
            </Button>
          )}
        </div>
      </div>
    </RegistrationLayout>
  );
};

export default GuestRegister;
