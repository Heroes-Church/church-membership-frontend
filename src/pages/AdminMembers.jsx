import { useEffect, useState } from 'react';
import Skeleton from '../components/common/Skeleton';
import Spinner from '../components/common/Spinner';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const AdminMembersSkeleton = () => (
  <div
    aria-busy="true"
    className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]"
  >
    <section className="rounded-lg border border-gray-200 bg-white p-6">
      <Skeleton className="mb-3 h-7 w-56 max-w-full" />
      <Skeleton className="mb-2 h-4 w-full max-w-xl" />
      <Skeleton className="mb-6 h-4 w-3/4 max-w-lg" />

      <div className="space-y-3">
        <div className="grid grid-cols-4 gap-3 border-b border-gray-200 p-3">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-3 w-full max-w-20" />
          ))}
        </div>
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="grid grid-cols-4 items-center gap-3 border-b border-gray-100 p-3"
          >
            {[0, 1, 2, 3].map((cell) => (
              <Skeleton
                key={cell}
                className={`h-4 w-full ${cell === 3 ? 'max-w-24' : 'max-w-32'}`}
              />
            ))}
          </div>
        ))}
      </div>
    </section>

    <section className="h-fit rounded-lg border border-gray-200 bg-white p-6">
      <Skeleton className="mb-5 h-6 w-48 max-w-full" />
      <div className="space-y-5">
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-full max-w-56" />
          </div>
        ))}
      </div>
    </section>
  </div>
);

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Walang login token. Mag-sign in muna bilang Admin.');
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    const validationMessage = Object.values(data.errors || {}).flat()[0];
    throw new Error(validationMessage || data.message || 'Hindi nagtagumpay ang request.');
  }

  return data;
}

const AdminMembers = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [classAttended, setClassAttended] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const loadAdminAndUsers = async () => {
      try {
        const meResponse = await apiRequest('/api/v1/auth/me');
        const currentUser = meResponse.user;

        if (!currentUser?.roles?.includes('Admin')) {
          throw new Error('Admin lang ang may access sa Member Management.');
        }

        setIsAdmin(true);

        const usersResponse = await apiRequest('/api/v1/users/all');
        setUsers(usersResponse.data || []);
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Hindi ma-load ang mga user.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadAdminAndUsers();
  }, []);

  const guestUsers = users.filter((user) => user.roles?.includes('Guest'));

  const handleSelectUser = async (user) => {
    setSelectedUser(user);
    setProfile(null);
    setClassAttended(false);
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoadingProfile(true);

    try {
      const response = await apiRequest(
        `/api/v1/users/${user.id}/member-profile`
      );

      setProfile(response.data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Hindi ma-load ang member profile.'
      );
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handlePromoteToMember = async () => {
    if (!selectedUser || !profile || !classAttended) {
      setErrorMessage(
        'Piliin ang user, tiyaking may member profile, at kumpirmahing nakadalo siya sa membership class.'
      );
      return;
    }

    if (!selectedUser.email_verified_at) {
      setErrorMessage('Hindi pa verified ang email ng account na ito.');
      return;
    }

    const confirmed = window.confirm(
      `Kumpirmahin na nakadalo na sa membership class si ${selectedUser.name}?`
    );

    if (!confirmed) {
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setIsUpdatingRole(true);

    try {
      await apiRequest(`/api/v1/users/${selectedUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({
          role: 'Member',
          membership_class_attended: true,
        }),
      });

      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === selectedUser.id
            ? { ...user, roles: ['Member'] }
            : user
        )
      );

      setSelectedUser((currentUser) => ({
        ...currentUser,
        roles: ['Member'],
      }));

      setClassAttended(false);
      setSuccessMessage(`${selectedUser.name} ay na-update na bilang Member.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Hindi na-update ang role. Subukan ulit.'
      );
    } finally {
      setIsUpdatingRole(false);
    }
  };

  if (isLoading) {
    return <AdminMembersSkeleton />;
  }

  if (!isAdmin) {
    return (
      <div className="p-8">
        <p className="text-red-700" role="alert">
          {errorMessage || 'Admin lang ang may access sa page na ito.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
      <section className="rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="mb-2 text-2xl font-bold text-gray-800">
          Guest / First-time Goers
        </h1>
        <p className="mb-6 text-sm text-gray-600">
          Piliin ang account para suriin ang member-registration details.
          Guest muna ang role hanggang makumpirma ng Admin ang membership class.
        </p>

        {guestUsers.length === 0 ? (
          <p className="text-gray-600">Walang Guest accounts sa ngayon.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-600">
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Email status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {guestUsers.map((user) => (
                  <tr key={user.id} className="border-b border-gray-100">
                    <td className="p-3">{user.name}</td>
                    <td className="p-3">{user.email}</td>
                    <td className="p-3">
                      {user.email_verified_at ? 'Verified' : 'Not verified'}
                    </td>
                    <td className="p-3">
                      <button
                        className="rounded border border-emerald-700 px-3 py-2 font-medium text-emerald-800 hover:bg-emerald-50"
                        onClick={() => handleSelectUser(user)}
                      >
                        Review profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="h-fit rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold text-gray-800">
          Review Member Details
        </h2>

        {!selectedUser ? (
          <p className="text-sm text-gray-600">
            Pumili ng Guest account sa listahan para makita ang profile.
          </p>
        ) : (
          <>
            <p className="mb-1 font-semibold">{selectedUser.name}</p>
            <p className="mb-5 text-sm text-gray-600">{selectedUser.email}</p>

            {isLoadingProfile && (
              <dl aria-busy="true" className="grid gap-4">
                {[0, 1, 2, 3, 4].map((item) => (
                  <div key={item} className="space-y-2">
                    <dt>
                      <Skeleton className="h-3 w-20" />
                    </dt>
                    <dd>
                      <Skeleton className="h-4 w-full max-w-56" />
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {profile && (
              <dl className="grid gap-3 text-sm">
                <div>
                  <dt className="font-semibold">Name</dt>
                  <dd>
                    {[
                      profile.first_name,
                      profile.middle_name,
                      profile.last_name,
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold">Date of birth</dt>
                  <dd>{profile.date_of_birth}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Phone</dt>
                  <dd>{profile.phone_number}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Gender</dt>
                  <dd>{profile.gender}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Address</dt>
                  <dd>
                    {[
                      profile.street_address,
                      profile.barangay,
                      profile.city_municipality,
                      profile.province,
                      profile.zip_code,
                    ]
                      .filter(Boolean)
                      .join(', ') || 'Walang address na inilagay.'}
                  </dd>
                </div>
              </dl>
            )}

            {profile && (
              <div className="mt-6 border-t border-gray-200 pt-5">
                <label className="flex items-start gap-3 text-sm text-gray-700">
                  <input
                    className="mt-1 accent-emerald-700"
                    type="checkbox"
                    checked={classAttended}
                    onChange={(event) => setClassAttended(event.target.checked)}
                    disabled={
                      !selectedUser.email_verified_at ||
                      selectedUser.roles?.includes('Member')
                    }
                  />
                  Nakumpirma ko na nakadalo ang taong ito sa membership class.
                </label>

                {!selectedUser.email_verified_at && (
                  <p className="mt-3 text-sm text-amber-700">
                    Hindi pa verified ang email. Hindi muna maaaring i-promote
                    sa Member.
                  </p>
                )}

                <button
                  aria-busy={isUpdatingRole}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={handlePromoteToMember}
                  disabled={
                    isUpdatingRole ||
                    !classAttended ||
                    !selectedUser.email_verified_at ||
                    selectedUser.roles?.includes('Member')
                  }
                >
                  {isUpdatingRole && <Spinner />}
                  Confirm and assign Member role
                </button>
              </div>
            )}
          </>
        )}

        {errorMessage && (
          <p className="mt-5 text-sm text-red-700" role="alert">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p className="mt-5 text-sm text-emerald-800" role="status">
            {successMessage}
          </p>
        )}
      </section>
    </div>
  );
};

export default AdminMembers;