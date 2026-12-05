import { useState } from 'react';
import { apiRequest } from '../../services/api';
import { Action } from './Shared';

export default function Activation() {
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [verified,setVerified] = useState(false);
  const [activated,setActivated] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const resend = e.nativeEvent.submitter?.value === 'resend';
    const fields = Object.fromEntries(new FormData(form));
    if (!form.elements.email.reportValidity()) return;
    setBusy(true);
    try {
      const action = resend ? 'resend' : verified ? 'complete' : 'status';
      const r = await apiRequest('/api/v1/auth/visitor-activation/'+action, {
        method:'POST',token:null,body:resend ? {email:fields.email} : fields
      });
      setVerified(action==='status' && r.status==='pending_activation');
      setMessage(r.message || '');
      if (action==='complete') {
        form.reset();
        setActivated(true);
      }
    } catch(error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <section className="mb-4 max-w-lg rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">My Account Status</h2>
    {!activated && <><p className="my-2 text-sm">{verified ? 'Pending activation. Set your password to activate your account.' : 'Enter your email and activation code to check your account status.'}</p>
    <form className="grid gap-2" onSubmit={submit}>
    {[['email','Email','email'],['otp','Activation code','text'],...(verified ? [['password','New password','password'],['password_confirmation','Confirm password','password']] : [])].map(([name,label,type])=>
      <label key={name}>{label}<input className="block w-full rounded border p-2" name={name} type={type} required readOnly={verified && type!=='password'} autoComplete={type==='password'?'new-password':name==='otp'?'one-time-code':'email'}/></label>)}
    <div><Action type="submit" disabled={busy}>{verified?'Activate account':'Check account status'}</Action><Action type="submit" formNoValidate value="resend" disabled={busy}>Resend code</Action></div>
    </form></>}<p role="status">{message}</p></section>;
}
