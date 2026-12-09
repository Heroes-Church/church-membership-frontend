import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Features03 from '../components/registration/Features03';

export default function SignupFeatures() {
  const { registrationType } = useParams();
  const navigate = useNavigate();

  if (registrationType !== 'member' && registrationType !== 'guest') {
    return <Navigate to="/" replace />;
  }

  return (
    <Features03
      registrationType={registrationType}
      onBack={() => navigate('/')}
      onContinue={() => navigate(registrationType === 'guest' ? '/register/guest' : '/register')}
    />
  );
}
