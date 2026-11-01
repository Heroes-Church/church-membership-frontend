import { useState } from 'react';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { useNavigate } from 'react-router-dom';


const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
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

      localStorage.setItem('token', data.token);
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
    <div className="flex h-screen w-full bg-white font-sans">
      
      {/* Left Column: Form Area */}
      <div className="w-full md:w-1/2 flex flex-col justify-center items-center px-8 sm:px-16 lg:px-24">
        <div className="w-full max-w-md">
          {/* Logo Placeholder */}
          <div className="mb-10 text-center">
            <h1 className="text-4xl font-bold text-heroes-green">heroes</h1>
            <p className="text-xs tracking-[0.3em] text-gray-400 mt-1 uppercase">Church</p>
          </div>
          
          <form onSubmit={handleLogin}>
            <Input 
              label="Email Address" 
              type="email" 
              placeholder="Email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
            
            <Input 
              label="Password" 
              type="password" 
              placeholder="Minimum of 8 characters" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />

            {errorMessage && (
              <p className="mb-4 text-sm text-red-600" role="alert">
                {errorMessage}
              </p>
            )}

            {/* Checkbox: Keep me logged in */}
            <div className="flex items-center mb-6 mt-1">
                <input type="checkbox" id="remember" className="mr-2 accent-heroes-green rounded" />
                <label htmlFor="remember" className="text-xs text-gray-500 cursor-pointer">Keep me logged in</label>
            </div>

            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          {/* Links Below Button */}
          <div className="mt-4 text-center flex flex-col items-center gap-6">
            <Button variant="ghost" onClick={() => navigate('/register/guest')}>
              I am a guest / first-time attendee
            </Button>
            
            <div className="w-full mt-4">
                 <Button variant="outline" onClick={() => navigate('/register')}>
                  Create Member Account
                 </Button>
            </div>
          </div>
          
          <p className="text-[10px] text-gray-400 text-center mt-12">Heroes Church @2026</p>
        </div>
      </div>

      {/* Right Column: Visual Area (Hidden on mobile) */}
      {/* We will add your image and the Nehemiah verse here soon! */}
      <div className="hidden md:flex md:w-1/2 bg-heroes-green relative p-12 flex-col justify-end">
         <div className="bg-white p-6 rounded-lg max-w-sm mb-12 shadow-lg relative z-10">
            <h2 className="text-2xl font-bold text-heroes-green mb-2">Nehemiah 7:1</h2>
            <p className="text-gray-700 text-sm">
              After the wall had been rebuilt and I had set the doors in place, the gatekeepers, the musicians and the Levites were appointed.
            </p>
         </div>
      </div>
    </div>
  );
};

export default Login;