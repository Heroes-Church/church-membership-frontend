import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import { EnrollmentButton, EnrollmentForm } from '../components/admin/EnrollmentControls';
import { visitorActivation } from '../services/visitorIdentityApi';

export default function VisitorActivation() {
  const [searchParams] = useSearchParams();
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState('');
  const [complete, setComplete] = useState(false);
  const recipientEmail = searchParams.get('email')?.trim() || '';
  const email = {
    name: 'email',
    label: 'Email address',
    type: 'email',
    required: true,
    maxLength: 255,
    initial: recipientEmail,
    readOnly: Boolean(recipientEmail),
  };

  return <AuthLayout>
    <h1 className="text-xl font-bold">Activate Visitor Account</h1>
    {notice && <p className="my-2 text-sm" role="status">{notice}</p>}
    {!recipientEmail ? <p className="mt-3 text-sm text-gray-600" role="status">
      Use the activation link sent to the email address provided to the church.
    </p> : !complete && <>
      <p className="mt-2 text-sm">Enter the code sent to your email and choose your password. Codes expire after ten minutes.</p>
      <EnrollmentForm key={recipientEmail} label="Activate Account" fields={[
        email,
        { name: 'otp', label: 'Email verification code', required: true, maxLength: 6, autoComplete: 'one-time-code' },
        { name: 'password', label: 'Choose a password', type: 'password', required: true, maxLength: 72, autoComplete: 'new-password' },
        { name: 'password_confirmation', label: 'Confirm password', type: 'password', required: true, maxLength: 72, autoComplete: 'new-password' },
      ]} save={async (body) => {
        const response = await visitorActivation('complete', body);
        return { data: response };
      }} onSaved={(response) => { setComplete(true); setNotice(response.message); }} />
      {!resending && <div className="mt-3"><EnrollmentButton onClick={() => setResending(true)}>Request a New Code</EnrollmentButton></div>}
      {resending && <EnrollmentForm key={`resend-${recipientEmail}`} label="Send Activation Code" fields={[email]}
        save={async (body) => ({ data: await visitorActivation('resend', body) })}
        onSaved={(response) => { setNotice(response.message); setResending(false); }} onCancel={() => setResending(false)} />}
    </>}
    <Link to="/" className="mt-4 inline-block font-semibold text-emerald-800 underline">Sign in</Link>
  </AuthLayout>;
}
