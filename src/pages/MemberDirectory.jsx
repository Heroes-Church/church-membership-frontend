import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { UsersRound, UserRoundPlus } from 'lucide-react';
import MemberDirectoryPanel from '../components/admin/MemberDirectoryPanel';
import Skeleton from '../components/common/Skeleton';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { ApiError, apiRequest, getToken } from '../services/api';

const MemberDirectorySkeleton = () => (
  <div aria-busy="true" className="overflow-x-auto">
    <div className="min-w-[640px]">
      <div className="grid grid-cols-4 gap-4 border-b border-gray-200 p-3">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-3 w-24 max-w-full" />
        ))}
      </div>
      {[0, 1, 2, 3, 4].map((row) => (
        <div
          key={row}
          className="grid grid-cols-4 gap-4 border-b border-gray-100 p-3"
        >
          {[0, 1, 2, 3].map((cell) => (
            <Skeleton
              key={cell}
              className={`h-4 w-full ${cell === 0 ? 'max-w-40' : 'max-w-32'}`}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

const MemberDirectory = () => {
  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadMembers = async () => {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const token = getToken();

        if (!token) {
          throw new Error('Please sign in to view the member directory.');
        }

        let result;

        try {
          result = await apiRequest(`/api/v1/members?page=${page}`, { token });
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            throw new Error(
              'Your sign-in has expired. Please sign in again.',
              { cause: error }
            );
          }

          if (error instanceof ApiError && error.status === 403) {
            throw new Error(
              'Your account does not have permission to view members.',
              { cause: error }
            );
          }

          throw error;
        }

        if (isMounted) {
          setMembers(Array.isArray(result.data) ? result.data : []);
          setPagination(result.meta || null);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : 'Could not connect to the server. Please try again.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadMembers();

    return () => {
      isMounted = false;
    };
  }, [page]);

  const currentPage = pagination?.current_page || page;
  const lastPage = pagination?.last_page || 1;
  const totalMembers = pagination?.total ?? members.length;

  return (
    <PageShell>
      <PageHeader
        title="Member directory"
        description={isLoading ? <Skeleton className="mt-2 h-4 w-40" /> : `Verified church members: ${totalMembers}`}
        icon={UsersRound}
        eyebrow="Community"
        actions={
          <Link
            to="/admin/members"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-heroes-green px-4 text-sm font-semibold text-heroes-green transition-colors hover:bg-heroes-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
          >
            <UserRoundPlus size={16} aria-hidden="true" className="mr-2" />
            Review guests
          </Link>
        }
      />

      <PageCard>
        {isLoading && <MemberDirectorySkeleton />}

        {!isLoading && errorMessage && (
          <PageError>
            <p>{errorMessage}</p>

            {errorMessage.toLowerCase().includes('sign in') && (
              <Link
                to="/"
                className="mt-3 inline-block font-semibold underline"
              >
                Go to sign in
              </Link>
            )}
          </PageError>
        )}

        {!isLoading && !errorMessage && members.length === 0 && (
          <p className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center text-sm text-gray-600">
            No Members are listed yet. Newly registered accounts remain Guests
            until an Admin confirms their membership.
          </p>
        )}

        {!isLoading && !errorMessage && members.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                    <th scope="col" className="p-3">Name</th>
                    <th scope="col" className="p-3">Email</th>
                    <th scope="col" className="p-3">Phone</th>
                    <th scope="col" className="p-3">City / Municipality</th>
                  </tr>
                </thead>

                <tbody>
                  {members.map((member) => (
                    <tr key={member.id} className="border-b border-gray-100 transition-colors hover:bg-gray-50/70">
                      <td className="p-3 font-medium text-gray-800">
                        {member.name}
                      </td>
                      <td className="p-3">{member.email}</td>
                      <td className="p-3">
                        {member.profile?.phone_number || 'Not provided'}
                      </td>
                      <td className="p-3">
                        {member.profile?.city_municipality || 'Not provided'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <nav className="mt-5 flex items-center justify-between gap-3 border-t border-gray-100 pt-4" aria-label="Member directory pagination">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1 || isLoading}
                className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>

              <span className="text-sm tabular-nums text-gray-600">
                Page {currentPage} of {lastPage}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(lastPage, current + 1))
                }
                disabled={currentPage >= lastPage || isLoading}
                className="min-h-10 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </nav>
          </>
        )}
      </PageCard>
    </PageShell>
  );
};

export default function MemberDirectoryPage() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const permissions = currentUser?.effectivePermissions ?? [];

  if (isLoadingCurrentUser) return <PageSkeleton label="Checking member access" variant="table" />;

  if (permissions.includes('members.view') || permissions.includes('members.create')) {
    return (
      <PageShell>
        <PageHeader
          title="Member directory"
          description="Find, review, and manage member records."
          icon={UsersRound}
          eyebrow="Community"
          actions={
            <Link
              to="/admin/members"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-heroes-green px-4 text-sm font-semibold text-heroes-green transition-colors hover:bg-heroes-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green"
            >
              <UserRoundPlus size={16} aria-hidden="true" className="mr-2" />
              Review guests
            </Link>
          }
        />
        <MemberDirectoryPanel
          permissions={permissions}
          currentUserId={currentUser.id}
          showHeading={false}
        />
      </PageShell>
    );
  }

  return <MemberDirectory />;
}
