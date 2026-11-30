import { useEffect, useState } from 'react';
import NewcomersBoard from '../components/admin/NewcomersBoard';
import { apiRequest, getToken } from '../services/api';

export default function AdminMembers() {
  const [newcomers, setNewcomers] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadNewcomers() {
      try {
        const token = getToken();

        if (!token) {
          throw new Error('Sign in as an admin to view newcomers.');
        }

        const currentUserResponse = await apiRequest(
          '/api/v1/auth/me',
          token
        );

        if (!currentUserResponse.user?.roles?.includes('Admin')) {
          throw new Error('Only admins can access the Newcomers page.');
        }

        if (isMounted) {
          setIsAdmin(true);
        }

        const usersResponse = await apiRequest('/api/v1/users/all', token);
        const guestUsers = Array.isArray(usersResponse.data)
          ? usersResponse.data.filter((user) => user.roles?.includes('Guest'))
          : [];

        if (isMounted) {
          setNewcomers(guestUsers);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load newcomers.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadNewcomers();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return (
      <p className="p-6 text-sm text-gray-500" role="status">
        Loading newcomers...
      </p>
    );
  }

  if (!isAdmin) {
    return (
      <p className="p-6 text-sm text-red-700" role="alert">
        {errorMessage || 'Only admins can access this page.'}
      </p>
    );
  }

  return (
    <div>
      {errorMessage && (
        <p className="mb-4 text-sm text-red-700" role="alert">
          {errorMessage}
        </p>
      )}
      <NewcomersBoard newcomers={newcomers} />
    </div>
  );
}
