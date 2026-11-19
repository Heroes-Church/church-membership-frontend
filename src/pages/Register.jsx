import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import RegistrationLayout from '../components/layout/RegistrationLayout';
import AccountCreationFields from '../components/registration/AccountCreationFields';
import {
  ReviewSection,
  ReviewValue,
} from '../components/registration/RegistrationReview';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/$/, '');

const steps = [
  'Account Creation',
  'Personal Details',
  'Address Information',
  'Final Review',
];

const months = [
  ['01', 'January'],
  ['02', 'February'],
  ['03', 'March'],
  ['04', 'April'],
  ['05', 'May'],
  ['06', 'June'],
  ['07', 'July'],
  ['08', 'August'],
  ['09', 'September'],
  ['10', 'October'],
  ['11', 'November'],
  ['12', 'December'],
];

const initialForm = {
  email: '',
  password: '',
  confirmPassword: '',
  firstName: '',
  middleName: '',
  lastName: '',
  birthMonth: '',
  birthDay: '',
  birthYear: '',
  phoneCountryCode: '+63',
  phoneNumber: '',
  gender: '',
  province: '',
  cityMunicipality: '',
  barangay: '',
  streetAddress: '',
  zipCode: '',
  termsAccepted: false,
};

const inputClassName =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/20';

const labelClassName = 'grid min-w-0 gap-2 text-xs font-medium text-gray-700';
const requiredMark = <span className="text-red-600">*</span>;

const Register = () => {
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

  const dateOfBirth =
    formData.birthYear && formData.birthMonth && formData.birthDay
      ? `${formData.birthYear}-${formData.birthMonth}-${formData.birthDay.padStart(2, '0')}`
      : '';

  const daysInSelectedMonth =
    formData.birthYear && formData.birthMonth
      ? new Date(
          Number(formData.birthYear),
          Number(formData.birthMonth),
          0
        ).getDate()
      : 31;

  const updateBirthPart = (field) => (event) => {
    const value = event.target.value;
    setFormData((current) => {
      const next = { ...current, [field]: value };

      if (field === 'birthMonth' || field === 'birthYear') {
        const month = Number(next.birthMonth);
        const year = Number(next.birthYear);
        const maxDay =
          month && year ? new Date(year, month, 0).getDate() : 31;

        if (Number(next.birthDay) > maxDay) {
          next.birthDay = '';
        }
      }

      return next;
    });
  };

  const goToStep = (nextStep) => {
    setErrorMessage('');
    setStep(nextStep);
  };

  const goToNextStep = () => {
    setErrorMessage('');

    if (step === 0) {
      if (!formData.email.trim()) {
        setErrorMessage('Enter your email address.');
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
    }

    if (step === 1) {
      const hasBirthDate =
        formData.birthYear && formData.birthMonth && formData.birthDay;
      const selectedBirthDate = new Date(`${dateOfBirth}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dateIsValid = hasBirthDate && selectedBirthDate < today;
      const phoneDigits = formData.phoneNumber.replace(/\D/g, '');

      if (
        !formData.firstName.trim() ||
        !formData.lastName.trim() ||
        !dateIsValid ||
        phoneDigits.length < 4 ||
        !formData.gender
      ) {
        setErrorMessage(
          'Complete the required personal details and enter a valid date of birth and phone number.'
        );
        return;
      }
    }

    goToStep(Math.min(step + 1, steps.length - 1));
  };

  const submitRegistration = async () => {
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const phoneNumber = `${formData.phoneCountryCode}${formData.phoneNumber.replace(/\D/g, '')}`;
      const response = await fetch(
        `${API_BASE_URL}/api/v1/auth/register/member`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: formData.email.trim(),
            password: formData.password,
            first_name: formData.firstName.trim(),
            middle_name: formData.middleName.trim() || null,
            last_name: formData.lastName.trim(),
            date_of_birth: dateOfBirth,
            phone_number: phoneNumber,
            gender: formData.gender,
            province: formData.province.trim() || null,
            city_municipality: formData.cityMunicipality.trim() || null,
            barangay: formData.barangay.trim() || null,
            street_address: formData.streetAddress.trim() || null,
            zip_code: formData.zipCode.trim() || null,
            terms_accepted: formData.termsAccepted,
          }),
        }
      );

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
        state: { email: formData.email.trim(), registrationType: 'member' },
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

  const renderAccountStep = () => (
    <AccountCreationFields
      formData={formData}
      updateField={updateField}
      isPasswordVisible={isPasswordVisible}
      onTogglePassword={() => setIsPasswordVisible((visible) => !visible)}
      isConfirmPasswordVisible={isConfirmPasswordVisible}
      onToggleConfirmPassword={() =>
        setIsConfirmPasswordVisible((visible) => !visible)
      }
    />
  );

  const renderPersonalStep = () => {
    const currentYear = new Date().getFullYear();

    return (
      <div className="grid max-w-4xl gap-6">
        <div className="grid gap-5 md:grid-cols-3">
          <label className={labelClassName}>
            <span>First Name {requiredMark}</span>
            <input
              className={inputClassName}
              autoComplete="given-name"
              placeholder="First Name"
              value={formData.firstName}
              onChange={updateField('firstName')}
              required
            />
          </label>
          <label className={labelClassName}>
            <span>Middle Name</span>
            <input
              className={inputClassName}
              autoComplete="additional-name"
              placeholder="Middle Name"
              value={formData.middleName}
              onChange={updateField('middleName')}
            />
          </label>
          <label className={labelClassName}>
            <span>Last Name {requiredMark}</span>
            <input
              className={inputClassName}
              autoComplete="family-name"
              placeholder="Last Name"
              value={formData.lastName}
              onChange={updateField('lastName')}
              required
            />
          </label>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-xs font-medium text-gray-700">
            Date of Birth {requiredMark}
          </legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="sr-only" htmlFor="birth-month">
              Birth month
            </label>
            <select
              id="birth-month"
              className={inputClassName}
              value={formData.birthMonth}
              onChange={updateBirthPart('birthMonth')}
              required
            >
              <option value="">Month</option>
              {months.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="birth-day">
              Birth day
            </label>
            <select
              id="birth-day"
              className={inputClassName}
              value={formData.birthDay}
              onChange={updateBirthPart('birthDay')}
              required
            >
              <option value="">Day</option>
              {Array.from({ length: daysInSelectedMonth }, (_, index) => {
                const day = String(index + 1).padStart(2, '0');
                return (
                  <option key={day} value={day}>
                    {index + 1}
                  </option>
                );
              })}
            </select>

            <label className="sr-only" htmlFor="birth-year">
              Birth year
            </label>
            <select
              id="birth-year"
              className={inputClassName}
              value={formData.birthYear}
              onChange={updateBirthPart('birthYear')}
              required
            >
              <option value="">Year</option>
              {Array.from({ length: 120 }, (_, index) => {
                const year = String(currentYear - index - 1);
                return (
                  <option key={year} value={year}>
                    {year}
                  </option>
                );
              })}
            </select>
          </div>
        </fieldset>

        <div className="grid gap-5 md:grid-cols-2">
          <label className={labelClassName}>
            <span>Phone Number {requiredMark}</span>
            <span className="flex overflow-hidden rounded-md border border-gray-300 focus-within:border-heroes-green focus-within:ring-2 focus-within:ring-heroes-green/20">
              <select
                className="border-r border-gray-300 bg-gray-50 px-3 text-sm text-gray-700 focus:outline-none"
                aria-label="Phone country calling code"
                value={formData.phoneCountryCode}
                onChange={updateField('phoneCountryCode')}
              >
                <option value="+63">🇵🇭 +63</option>
                <option value="+1">🇺🇸 +1</option>
                <option value="+44">🇬🇧 +44</option>
                <option value="+61">🇦🇺 +61</option>
                <option value="+65">🇸🇬 +65</option>
              </select>
              <input
                className="min-w-0 flex-1 px-3 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400"
                type="tel"
                autoComplete="tel-national"
                placeholder="Phone Number"
                value={formData.phoneNumber}
                onChange={updateField('phoneNumber')}
                required
              />
            </span>
          </label>

          <label className={labelClassName}>
            <span>Gender {requiredMark}</span>
            <select
              className={inputClassName}
              value={formData.gender}
              onChange={updateField('gender')}
              required
            >
              <option value="">Select your gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </label>
        </div>
      </div>
    );
  };

  const renderAddressStep = () => (
    <div className="grid max-w-4xl gap-6 md:grid-cols-2">
      <label className={`${labelClassName} md:col-span-1`}>
        <span>Province</span>
        <input
          className={inputClassName}
          autoComplete="address-level1"
          placeholder="Select your province"
          value={formData.province}
          onChange={updateField('province')}
        />
      </label>
      <span className="hidden md:block" aria-hidden="true" />
      <label className={labelClassName}>
        <span>City / Municipality</span>
        <input
          className={inputClassName}
          autoComplete="address-level2"
          placeholder="City / Municipality"
          value={formData.cityMunicipality}
          onChange={updateField('cityMunicipality')}
        />
      </label>
      <label className={labelClassName}>
        <span>Barangay</span>
        <input
          className={inputClassName}
          placeholder="Barangay"
          value={formData.barangay}
          onChange={updateField('barangay')}
        />
      </label>
      <label className={labelClassName}>
        <span>Street Name / Unit No.</span>
        <input
          className={inputClassName}
          autoComplete="street-address"
          placeholder="Street Name / Unit No."
          value={formData.streetAddress}
          onChange={updateField('streetAddress')}
        />
      </label>
      <label className={labelClassName}>
        <span>ZIP Code</span>
        <input
          className={inputClassName}
          autoComplete="postal-code"
          placeholder="ZIP Code"
          value={formData.zipCode}
          onChange={updateField('zipCode')}
        />
      </label>
    </div>
  );

  const renderReviewStep = () => (
    <div className="rounded-md border border-gray-200 px-5 sm:px-7">
      <ReviewSection title="Account Creation" onEdit={() => goToStep(0)}>
        <ReviewValue label="Email Address" value={formData.email} />
        <ReviewValue label="Password" value="•••••••• (hidden)" />
      </ReviewSection>

      <ReviewSection title="Personal Details" onEdit={() => goToStep(1)}>
        <ReviewValue
          label="Full Name"
          value={[formData.firstName, formData.middleName, formData.lastName]
            .filter(Boolean)
            .join(' ')}
        />
        <ReviewValue label="Date of Birth" value={dateOfBirth} />
        <ReviewValue
          label="Phone Number"
          value={`${formData.phoneCountryCode} ${formData.phoneNumber}`}
        />
        <ReviewValue label="Gender" value={formData.gender} />
      </ReviewSection>

      <ReviewSection title="Address Information" onEdit={() => goToStep(2)}>
        <ReviewValue label="Province" value={formData.province} />
        <ReviewValue
          label="City / Municipality"
          value={formData.cityMunicipality}
        />
        <ReviewValue label="Barangay" value={formData.barangay} />
        <ReviewValue
          label="Street Name / Unit No."
          value={formData.streetAddress}
        />
        <ReviewValue label="ZIP Code" value={formData.zipCode} />
      </ReviewSection>

      <p className="mb-5 rounded-md bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">
        After email verification, your account starts as Guest / First-time
        Goer. An Admin will confirm your membership before assigning the Member
        role.
      </p>
    </div>
  );

  const stepContent = [
    renderAccountStep,
    renderPersonalStep,
    renderAddressStep,
    renderReviewStep,
  ][step]();

  return (
    <RegistrationLayout activeStep={step}>
      <header className="mb-10">
        <h1 className="mb-1 text-2xl font-semibold text-gray-900 sm:text-3xl">
          {steps[step]}
        </h1>
        <p className="text-sm text-gray-500">
          {step === 3
            ? 'Take a moment to ensure your details are correct.'
            : 'Please provide your account information to begin your registration.'}
        </p>
      </header>

      {stepContent}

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
              step === 0 ? navigate('/') : goToStep(Math.max(0, step - 1))
            }
            disabled={isSubmitting}
          >
            {step === 0 ? '← Home' : '← Back'}
          </Button>
        </div>

        <div className="w-40 sm:w-52">
          {step < steps.length - 1 ? (
            <Button variant="primary" onClick={goToNextStep}>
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

export default Register;
