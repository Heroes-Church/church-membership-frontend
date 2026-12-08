import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  CalendarDays,
  CircleUserRound,
  HeartHandshake,
  Megaphone,
  QrCode,
  UsersRound,
} from 'lucide-react';
import { date, useDashboardData } from '../components/dashboard/Shared';
import {
  PageCard,
  PageError,
  PageSkeleton,
} from '../components/common/PageLayout';
import QrPayload from '../components/attendance/QrPayload';
import Skeleton from '../components/common/Skeleton';

const profileTabs = ['Overview', 'Community', 'Activities', 'Attendance'];

const initialsFor = (name) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

function DigitalIdCard({ name, onProfilePicture }) {
  const { data: result, error } = useDashboardData('attendance/my-id');
  const id = result?.data;

  useEffect(() => {
    onProfilePicture(id?.profile_picture || '');
  }, [id?.profile_picture, onProfilePicture]);

  return (
    <PageCard className="self-start">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <QrCode size={18} className="text-heroes-green" aria-hidden="true" />
        Digital Church ID
      </h2>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          Digital Church ID could not be loaded: {error}
        </p>
      ) : !result ? (
        <div role="status" aria-busy="true" className="space-y-3">
          <Skeleton className="mx-auto aspect-square w-48 max-w-full" />
          <Skeleton className="mx-auto h-4 w-36" />
        </div>
      ) : id?.credential_status !== 'active' || !id.qr_payload ? (
        <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
          <p className="font-medium text-gray-800">
            {id?.credential_status === 'revoked'
              ? 'Credential revoked'
              : id?.credential_status === 'unavailable'
                ? 'Credential unavailable'
                : 'Credential not issued'}
          </p>
          <p className="mt-1">
            Ask authorized church staff for help with your Digital Church ID.
          </p>
        </div>
      ) : (
        <>
          <div className="mx-auto w-full max-w-56 rounded-xl border border-gray-200 p-3">
            <QrPayload value={id.qr_payload} />
          </div>
          <p className="text-center text-sm font-medium text-gray-800">
            {id.attendance_reference || name}
          </p>
          <p className="text-center text-xs text-gray-500">
            Present this code to authorized attendance personnel.
          </p>
          <Link
            to="/church-id"
            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gray-200 px-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            View full Church ID
          </Link>
        </>
      )}
    </PageCard>
  );
}

function AttendancePanel({ timezone }) {
  const [page, setPage] = useState(1);
  const { data: result, error } = useDashboardData(
    `dashboard/attendance-history?page=${page}`,
  );

  if (!result && !error) {
    return (
      <PageCard role="status" aria-busy="true" className="space-y-4">
        <Skeleton className="h-5 w-44" />
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-12 w-full" />
        ))}
      </PageCard>
    );
  }
  if (error) return <PageError>Attendance history could not be loaded: {error}</PageError>;

  const entries = Array.isArray(result?.data) ? result.data : [];
  return (
    <PageCard>
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <CalendarDays size={18} className="text-heroes-green" aria-hidden="true" />
        Attendance History
      </h2>
      {entries.length ? (
        <ul className="divide-y divide-gray-100">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <span className="font-medium text-gray-800">
                {entry.service || 'Church service'}
              </span>
              <time className="text-sm text-gray-500">
                {date(entry.started_at, timezone, true)}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">No attendance recorded yet.</p>
      )}
      <div className="flex items-center justify-between border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-xs text-gray-500">Page {page}</span>
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          disabled={!result?.next_page_url}
          className="rounded-md border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </PageCard>
  );
}

function MemberProfileView({ currentUser }) {
  const { data: dashboard, error: dashboardError } = useDashboardData('dashboard');
  const [activeTab, setActiveTab] = useState('Overview');
  const [profilePicture, setProfilePicture] = useState('');
  const name = dashboard?.name || currentUser.name || 'Church Account';
  const role = currentUser.roles?.[0] || dashboard?.membership || 'Member';
  const joined = currentUser.created_at
    ? new Date(currentUser.created_at)
    : null;
  const joinedLabel =
    joined && !Number.isNaN(joined.getTime())
      ? joined.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null;
  const profileDetails = Object.entries(dashboard?.profile || {});

  if (!dashboard && !dashboardError) {
    return <PageSkeleton label="Loading member profile" variant="profile" />;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-0 pb-8">
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div
          aria-hidden="true"
          className="h-32 sm:h-44"
          style={{
            background:
              'linear-gradient(115deg, var(--church-primary, #007F73) 0%, color-mix(in srgb, var(--church-primary, #007F73) 55%, #6b21a8) 58%, #9ab6de 100%)',
          }}
        />
        <div className="flex flex-wrap items-end gap-4 px-5 pb-5 sm:px-8">
          <div className="-mt-12 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-heroes-light text-2xl font-bold text-heroes-green shadow-sm">
            {profilePicture || currentUser.avatar_url ? (
              <img
                src={profilePicture || currentUser.avatar_url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              initialsFor(name)
            )}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="break-words text-xl font-semibold text-gray-900 sm:text-2xl">
              {name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
                {role}
              </span>
              {joinedLabel && (
                <span className="rounded-full border border-heroes-green/30 px-2.5 py-1 text-xs text-gray-600">
                  Joined {joinedLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div
        className="mt-5 flex flex-wrap gap-2 border-b border-gray-200"
        role="tablist"
        aria-label="Profile sections"
      >
        {profileTabs.map((tab) => (
          <button
            key={tab}
            id={`profile-tab-${tab.toLowerCase()}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls="profile-panel"
            onClick={() => setActiveTab(tab)}
            className={`min-h-11 border-b-2 px-3 text-sm transition-colors ${
              activeTab === tab
                ? 'border-heroes-green font-semibold text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div
        id="profile-panel"
        role="tabpanel"
        aria-labelledby={`profile-tab-${activeTab.toLowerCase()}`}
        className="pt-5"
      >
        {dashboardError && (
          <PageError className="mb-5">
            Profile activity could not be loaded: {dashboardError}
          </PageError>
        )}

        {activeTab === 'Overview' && (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)]">
            <PageCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <CircleUserRound
                  size={19}
                  className="text-heroes-green"
                  aria-hidden="true"
                />
                Profile Details
              </h2>
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-gray-500">Email</dt>
                  <dd className="mt-1 break-all text-sm font-medium text-gray-900">
                    {currentUser.email || 'Not recorded'}
                  </dd>
                </div>
                {profileDetails.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs font-medium text-gray-500">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium text-gray-900">
                      {value || 'Not recorded'}
                    </dd>
                  </div>
                ))}
              </dl>
            </PageCard>
            {currentUser.modules?.church_id === true ? (
              <DigitalIdCard
                name={name}
                onProfilePicture={setProfilePicture}
              />
            ) : (
              <PageCard className="self-start">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <QrCode size={18} className="text-heroes-green" aria-hidden="true" />
                  Digital Church ID
                </h2>
                <p className="text-sm text-gray-500">
                  A Digital Church ID is not available for this account.
                </p>
              </PageCard>
            )}
          </div>
        )}

        {activeTab === 'Community' && (
          <div className="grid items-start gap-5 md:grid-cols-2">
            <PageCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <UsersRound size={18} className="text-heroes-green" aria-hidden="true" />
                Groups
              </h2>
              {dashboard?.groups?.length ? (
                <ul className="space-y-3">
                  {dashboard.groups.map((group) => (
                    <li key={group.id} className="border-b border-gray-100 pb-3 last:border-0">
                      <p className="font-medium text-gray-900">{group.name}</p>
                      {group.description && (
                        <p className="mt-1 text-sm text-gray-500">{group.description}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No community groups are listed.</p>
              )}
            </PageCard>
            <PageCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <HeartHandshake size={18} className="text-heroes-green" aria-hidden="true" />
                Ministries
              </h2>
              {dashboard?.ministries?.length ? (
                <ul className="space-y-3">
                  {dashboard.ministries.map((ministry) => (
                    <li key={ministry.id} className="border-b border-gray-100 pb-3 last:border-0">
                      <p className="font-medium text-gray-900">{ministry.name}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No ministry participation is listed.</p>
              )}
            </PageCard>
          </div>
        )}

        {activeTab === 'Activities' && (
          <div className="grid items-start gap-5 md:grid-cols-2">
            <PageCard>
              <h2 className="text-base font-semibold">Membership Progress</h2>
              {dashboard?.stage && (
                <p className="text-sm text-gray-600">Current step · {dashboard.stage}</p>
              )}
              {dashboard?.milestones?.length ? (
                <ul className="list-disc space-y-2 pl-5 text-sm text-gray-700">
                  {dashboard.milestones.map((milestone) => (
                    <li key={milestone}>{milestone}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No recent membership activity.</p>
              )}
            </PageCard>
            <PageCard>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Megaphone size={18} className="text-heroes-green" aria-hidden="true" />
                Recent Announcements
              </h2>
              {dashboard?.announcements?.length ? (
                <ul className="space-y-4">
                  {dashboard.announcements.map((announcement) => (
                    <li key={announcement.id} className="border-b border-gray-100 pb-3 last:border-0">
                      <p className="font-medium text-gray-900">{announcement.title}</p>
                      <p className="mt-1 text-sm text-gray-600">{announcement.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">No recent announcements.</p>
              )}
            </PageCard>
          </div>
        )}

        {activeTab === 'Attendance' && (
          <AttendancePanel timezone={dashboard?.timezone} />
        )}
      </div>
    </div>
  );
}

export default function MemberProfile() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();

  if (isLoadingCurrentUser) {
    return <PageSkeleton label="Loading member profile" variant="profile" />;
  }
  if (!currentUser) {
    return (
      <PageError>
        <Link to="/" className="font-semibold underline">
          Sign in
        </Link>{' '}
        to view your profile.
      </PageError>
    );
  }

  return <MemberProfileView key={currentUser.id} currentUser={currentUser} />;
}
