import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';

const steps = [
  'Account Creation',
  'Personal Details',
  'Address Information',
  'Final Review',
];

const initialForm = {
  email: '',
  password: '',
  confirmPassword: '',
  firstName: '',
  middleName: '',
  lastName: '',
  dateOfBirth: '',
  phoneNumber: '',
  gender: '',
  province: '',
  cityMunicipality: '',
  barangay: '',
  streetAddress: '',
  zipCode: '',
  termsAccepted: false,
};

const fieldClassName =
  'w-full rounded-md border border-gray-300 p-3 text-sm focus:border-heroes-green focus:outline-none';

const Register = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(initialForm);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    const value = event.target.type === 'checkbox'
      ? event.target.checked
      : event.target.value;

    setFormData((current) => ({ ...current, [field]: value }));
  };

  const goToNextStep = () => {
    setErrorMessage('');

    if (step === 0) {
      if (!formData.email.trim()) {
        setErrorMessage('Ilagay ang email address.');
        return;
      }

      if (formData.password.length < 8) {
        setErrorMessage('Dapat hindi bababa sa 8 characters ang password.');
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setErrorMessage('Hindi magkapareho ang password at confirm password.');
        return;
      }

      if (!formData.termsAccepted) {
        setErrorMessage('Kailangan mong sumang-ayon sa terms and conditions.');
        return;
      }
    }

    if (step === 1) {
      const requiredFields = [
        formData.firstName,
        formData.lastName,
        formData.dateOfBirth,
        formData.phoneNumber,
        formData.gender,
      ];

      if (requiredFields.some((value) => !value.trim())) {
        setErrorMessage('Punan ang lahat ng kinakailangang personal details.');
        return;
      }
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const submitRegistration = async () => {
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/register/member`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          first_name: formData.firstName,
          middle_name: formData.middleName || null,
          last_name: formData.lastName,
          date_of_birth: formData.dateOfBirth,
          phone_number: formData.phoneNumber,
          gender: formData.gender,
          province: formData.province || null,
          city_municipality: formData.cityMunicipality || null,
          barangay: formData.barangay || null,
          street_address: formData.streetAddress || null,
          zip_code: formData.zipCode || null,
          terms_accepted: formData.termsAccepted,
        }),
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

  const renderAccountStep = () => (
    <div className="grid gap-5">
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        Email Address <span className="text-red-600">*</span>
        <input
          className={fieldClassName}
          type="email"
          autoComplete="email"
          value={formData.email}
          onChange={updateField('email')}
          required
        />
      </label>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Password <span className="text-red-600">*</span>
          <input
            className={fieldClassName}
            type="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={updateField('password')}
            required
          />
        </label>
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Confirm Password <span className="text-red-600">*</span>
          <input
            className={fieldClassName}
            type="password"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={updateField('confirmPassword')}
            required
          />
        </label>
      </div>

      <label className="flex items-start gap-2 text-sm text-gray-600">
        <input
          className="mt-1 accent-heroes-green"
          type="checkbox"
          checked={formData.termsAccepted}
          onChange={updateField('termsAccepted')}
        />
        I have read and agree to the terms and conditions.
      </label>
    </div>
  );

  const renderPersonalStep = () => (
    <div className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-3">
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          First Name *
          <input className={fieldClassName} value={formData.firstName} onChange={updateField('firstName')} required />
        </label>
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Middle Name
          <input className={fieldClassName} value={formData.middleName} onChange={updateField('middleName')} />
        </label>
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Last Name *
          <input className={fieldClassName} value={formData.lastName} onChange={updateField('lastName')} required />
        </label>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Date of Birth *
          <input className={fieldClassName} type="date" value={formData.dateOfBirth} onChange={updateField('dateOfBirth')} required />
        </label>
        <label className="grid gap-2 text-sm font-medium text-gray-700">
          Phone Number *
          <input className={fieldClassName} type="tel" autoComplete="tel" value={formData.phoneNumber} onChange={updateField('phoneNumber')} required />
        </label>
      </div>

      <label className="grid gap-2 text-sm font-medium text-gray-700">
        Gender *
        <select className={fieldClassName} value={formData.gender} onChange={updateField('gender')} required>
          <option value="">Select your gender</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Prefer not to say">Prefer not to say</option>
        </select>
      </label>
    </div>
  );

  const renderAddressStep = () => (
    <div className="grid gap-5 md:grid-cols-2">
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        Province
        <input className={fieldClassName} value={formData.province} onChange={updateField('province')} />
      </label>
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        City / Municipality
        <input className={fieldClassName} value={formData.cityMunicipality} onChange={updateField('cityMunicipality')} />
      </label>
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        Barangay
        <input className={fieldClassName} value={formData.barangay} onChange={updateField('barangay')} />
      </label>
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        Street Name / Unit No.
        <input className={fieldClassName} value={formData.streetAddress} onChange={updateField('streetAddress')} />
      </label>
      <label className="grid gap-2 text-sm font-medium text-gray-700">
        ZIP Code
        <input className={fieldClassName} value={formData.zipCode} onChange={updateField('zipCode')} />
      </label>
    </div>
  );

  const renderReviewStep = () => (
    <div className="grid gap-6 text-sm">
      <section>
        <h3 className="mb-3 font-semibold text-gray-800">Account Creation</h3>
        <p>Email: {formData.email}</p>
        <p>Password: •••••••• (nakatago)</p>
      </section>
      <section>
        <h3 className="mb-3 font-semibold text-gray-800">Personal Details</h3>
        <p>Name: {[formData.firstName, formData.middleName, formData.lastName].filter(Boolean).join(' ')}</p>
        <p>Date of Birth: {formData.dateOfBirth}</p>
        <p>Phone: {formData.phoneNumber}</p>
        <p>Gender: {formData.gender}</p>
      </section>
      <section>
        <h3 className="mb-3 font-semibold text-gray-800">Address Information</h3>
        <p>{[formData.streetAddress, formData.barangay, formData.cityMunicipality, formData.province, formData.zipCode].filter(Boolean).join(', ') || 'Walang inilagay na address.'}</p>
      </section>
      <p className="rounded-md bg-emerald-50 p-3 text-emerald-800">
        Pagkatapos ma-verify ang email, Guest/First-time Goer muna ang role.
        Admin ang mag-a-update sa Member pagkatapos makumpirma ang membership class.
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
    <div className="flex min-h-screen bg-white font-sans">
      <aside className="hidden w-56 border-r border-gray-200 p-6 md:block">
        <button className="mb-12 font-semibold text-emerald-700" onClick={() => navigate('/')}>
          heroes <span className="block text-xs tracking-widest">CHURCH</span>
        </button>
        <ol className="grid gap-6">
          {steps.map((label, index) => (
            <li key={label} className={index === step ? 'font-semibold text-emerald-800' : 'text-gray-500'}>
              <span className="mr-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50">
                {index + 1}
              </span>
              {label}
            </li>
          ))}
          <li className="text-gray-500">
            <span className="mr-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50">
              5
            </span>
            Verify Code
          </li>
        </ol>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-3xl">
          <div className="mb-8 flex justify-end text-sm text-gray-600">
            Already have an account?
            <button className="ml-2 font-semibold text-emerald-700" onClick={() => navigate('/')}>
              Login Here
            </button>
          </div>

          <h1 className="mb-2 text-3xl font-semibold text-gray-900">
            {steps[step]}
          </h1>
          <p className="mb-8 text-sm text-gray-500">
            Create an account for an existing Heroes Church member.
          </p>

          {stepContent}

          {errorMessage && (
            <p className="mt-5 text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="mt-10 flex justify-between gap-4">
            <Button
              variant="outline"
              onClick={() => (step === 0 ? navigate('/') : setStep((current) => current - 1))}
              disabled={isSubmitting}
            >
              {step === 0 ? 'Home' : 'Back'}
            </Button>

            {step < steps.length - 1 ? (
              <Button variant="primary" onClick={goToNextStep}>
                Next Step
              </Button>
            ) : (
              <Button variant="primary" onClick={submitRegistration} disabled={isSubmitting}>
                {isSubmitting ? 'Creating account...' : 'Send Verification Code'}
              </Button>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-gray-500">
            Registering as a guest instead?{' '}
            <button className="font-semibold text-emerald-700" onClick={() => navigate('/register/guest')}>
              Create a guest account
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Register;
