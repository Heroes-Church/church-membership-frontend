import { memberSections } from '../services/authorization';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { ClipboardList, UserRoundPlus, UsersRound } from 'lucide-react';
import GuestsNewcomersPanel from '../components/admin/GuestsNewcomersPanel';
import MemberDirectoryPanel from '../components/admin/MemberDirectoryPanel';
import MembershipEnrollmentDialog from '../components/admin/MembershipEnrollmentDialog';
import MembershipProcessBoard from '../components/admin/MembershipProcessBoard';
import WorkflowConfigurationPanel from '../components/admin/WorkflowConfigurationPanel';
import {
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';

const tabs = [
  { id: 'directory', label: 'Member Directory', icon: UsersRound },
  { id: 'visitors', label: 'Guests & Newcomers', icon: UserRoundPlus },
  { id: 'process', label: 'Membership Process', icon: ClipboardList },
];

export default function AdminMembers() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState('directory');
  const [revision, setRevision] = useState(0);
  const [enrollment, setEnrollment] = useState(null);

  useEffect(() => {
    if (location.state?.openCreateMember) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  if (isLoadingCurrentUser) {
    return <PageSkeleton label="Checking member access" variant="table" />;
  }
  if (!currentUser) {
    return <PageShell><PageError><Link to="/" className="font-semibold underline">Sign in</Link> to manage members.</PageError></PageShell>;
  }

  const permissions = Array.isArray(currentUser.effectivePermissions)
    ? currentUser.effectivePermissions
    : [];
  const sections = memberSections({ ...currentUser, effectivePermissions: permissions });
  const visibleTabs = tabs.filter(({ id }) => sections[id]);
  const activeTab = sections[tab] ? tab : visibleTabs[0]?.id;
  const refresh = () => setRevision((value) => value + 1);

  return <PageShell className="space-y-4">
    <PageHeader
      title="Member Management"
      description="Manage member records, guests, newcomers, and membership progress."
    />
    {visibleTabs.length === 0 ? <PageError>Member-management access is required.</PageError> : <>
      <div className="flex flex-wrap gap-2 border-b border-gray-200" role="tablist" aria-label="Member management sections">
        {visibleTabs.map(({ id, label, icon: Icon }) => <button
          key={id}
          id={`member-tab-${id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === id}
          aria-controls={`member-panel-${id}`}
          onClick={() => { setTab(id); setEnrollment(null); }}
          className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${activeTab === id ? 'border-heroes-green text-heroes-green' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <Icon size={16} aria-hidden="true" />{label}
        </button>)}
      </div>
      <div id={`member-panel-${activeTab}`} role="tabpanel" aria-labelledby={`member-tab-${activeTab}`}>
        {activeTab === 'directory' && <MemberDirectoryPanel permissions={permissions} currentUserId={currentUser.id}
          openCreateRequest={location.state?.openCreateMember === true} />}
        {activeTab === 'visitors' && <GuestsNewcomersPanel permissions={permissions} revision={revision}
          onUpdate={refresh} onViewEnrollment={setEnrollment} />}
        {activeTab === 'process' && <>
          <MembershipProcessBoard permissions={permissions} revision={revision}
            onUpdate={refresh} onViewEnrollment={setEnrollment} />
          <WorkflowConfigurationPanel permissions={permissions} />
        </>}
      </div>
      {enrollment && <MembershipEnrollmentDialog key={enrollment} id={enrollment} permissions={permissions}
        onClose={() => setEnrollment(null)} onUpdate={refresh} />}
    </>}
  </PageShell>;
}
