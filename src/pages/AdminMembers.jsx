import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { CircleAlert, UsersRound, UserRoundPlus } from 'lucide-react';
import NewcomersBoard from '../components/admin/NewcomersBoard';
import MemberDirectoryPanel from '../components/admin/MemberDirectoryPanel';
import { ApiError } from '../services/api';
import { listAllUsers } from '../services/memberApi';

export default function AdminMembers() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const [tab, setTab] = useState('directory');
  const [newcomers, setNewcomers] = useState([]);
  const [loadingNewcomers, setLoadingNewcomers] = useState(false);
  const [newcomersLoaded, setNewcomersLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const permissions = currentUser?.effectivePermissions ?? [];

  useEffect(() => {
    if (tab !== 'newcomers' || !currentUser || newcomersLoaded) return;

    let active = true;

    async function loadNewcomersOnly() {
      setLoadingNewcomers(true);
      setErrorMessage('');
      try {
        const users = await listAllUsers();
        if (!active) return;
        setNewcomers(Array.isArray(users.data)
          ? users.data.filter((user) => user.roles?.includes('Guest'))
          : []);
        setNewcomersLoaded(true);
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setErrorMessage('Your sign-in has expired. Please sign in again.');
        } else if (error instanceof ApiError && error.status === 403) {
          setErrorMessage('Your account does not have permission to view Guest accounts.');
        } else {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load newcomers.');
        }
      } finally {
        if (active) setLoadingNewcomers(false);
      }
    }

    void loadNewcomersOnly();
    return () => { active = false; };
  }, [tab, currentUser, newcomersLoaded]);

  if (isLoadingCurrentUser) {
    return <p className="text-sm text-gray-500" role="status">Checking member access…</p>;
  }

  if (!currentUser) {
    return <p className="text-sm text-red-700" role="alert"><Link to="/" className="font-semibold underline">Sign in</Link> to manage members.</p>;
  }

  const tabs = [
    { id: 'directory', label: 'Member Directory', icon: UsersRound },
    { id: 'newcomers', label: 'Newcomers', icon: UserRoundPlus },
  ];

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">
          <CircleAlert size={18} />
          <span>{errorMessage}</span>
          {errorMessage.toLowerCase().includes('sign in') && <Link to="/" className="ml-auto font-semibold underline">Sign in</Link>}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-gray-200" role="tablist" aria-label="Member management sections">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold ${tab === id ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      {tab === 'directory' && (
        <MemberDirectoryPanel permissions={permissions} currentUserId={currentUser.id} />
      )}

      {tab === 'newcomers' && (
        <NewcomersBoard
          newcomers={newcomers}
          isLoading={loadingNewcomers}
          errorMessage={errorMessage}
        />
      )}
    </div>
  );
}
