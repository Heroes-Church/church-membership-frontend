import { useEffect, useRef, useState } from 'react';
import { KeyRound, Plus } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { MembersPanel, PermissionsPanel, RolesPanel } from '../components/admin/AccessPanels';
import Skeleton from '../components/common/Skeleton';
import StatusAlert from '../components/common/StatusAlert';
import { showToast } from '../components/common/toast';
import {
  PageCard,
  PageError,
  PageHeader,
  PageShell,
  PageSkeleton,
} from '../components/common/PageLayout';
import { apiRequest, getJson, getToken } from '../services/api';
import './AccessManagement.css';

const accessPath = '/api/v1/admin/access';

const views = [
  { id: 'role', label: 'By Role' },
  { id: 'user', label: 'By User' },
];

const byLabel = (first, second) => first.label.localeCompare(second.label);

function Editor({ currentUser }) {
  const [data, setData] = useState(null);
  const [view, setView] = useState('role');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [createRoleOpen, setCreateRoleOpen] = useState(false);
  const [permissionCatalogOpen, setPermissionCatalogOpen] = useState(false);
  const viewButtons = useRef({});
  const permissionCatalogRef = useRef(null);
  const token = getToken();
  const canCreateMember = currentUser.effectivePermissions?.includes('members.create');
  const pageTitle = view === 'role' ? 'Permissions & Roles' : 'User Management';
  const pageDescription = view === 'role'
    ? 'Configure access levels and permissions for church roles and individual users.'
    : 'Manage member accounts, roles, and access to church systems.';

  useEffect(() => {
    if (permissionCatalogOpen) {
      permissionCatalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [permissionCatalogOpen]);

  useEffect(() => {
    let active = true;
    getJson(accessPath, { token }).then(catalog => {
      if (active) setData(catalog);
    }).catch(error => {
      if (active) setNotice({ error: true, message: error.message });
    });
    return () => { active = false; };
  }, [attempt, token]);

  function goToView(id, focus = false) {
    if (view === id || busy) return;
    setView(id);
    setNotice(null);
    if (focus) viewButtons.current[id]?.focus();
  }

  function handleViewKey(event, index) {
    let next;
    if (event.key === 'ArrowLeft') next = (index + views.length - 1) % views.length;
    if (event.key === 'ArrowRight') next = (index + 1) % views.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = views.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    goToView(views[next].id, true);
  }

  function goToPermissionManagement(target) {
    if (busy) return;
    goToView('role', target !== 'roles');
    if (target === 'roles') setCreateRoleOpen(true);
    if (target === 'permissions') setPermissionCatalogOpen(true);
  }

  async function mutate(path, method, body, update, message) {
    setBusy(true);
    setNotice(null);
    try {
      const result = await apiRequest(`${accessPath}${path}`, { token, method, body });
      setData(current => update(current, result));
      setAttempt(value => value + 1);
      window.dispatchEvent(new Event('heroes-access-changed'));
      setNotice({ message });
      showToast({ title: 'Changes saved', description: message, variant: 'success' });
      return result ?? true;
    } catch (error) {
      setNotice({ error: true, message: error.message });
      return null;
    } finally {
      setBusy(false);
    }
  }

  const saveMember = (member, changes) => mutate(`/users/${member.id}`, 'PATCH', changes,
    (current, updated) => ({ ...current, members: current.members.map(item => item.id === updated.id ? updated : item) }),
    `Access updated for ${member.name}.`);

  async function createRole(label) {
    const role = await mutate('/roles', 'POST', { label },
      (current, { id }) => ({
        ...current,
        roles: [...current.roles, { id, label, permissions: [], assignable: true, editable: true, additions_allowed: true, deletable: true }].sort(byLabel),
      }),
      `${label} was created. Choose the permissions it should grant.`);
    return role?.id;
  }

  async function deleteRole(role) {
    const deleted = await mutate(`/roles/${role.id}`, 'DELETE', undefined,
      current => ({
        ...current,
        roles: current.roles.filter(item => item.id !== role.id),
        members: current.members.map(member => ({
          ...member,
          custom_role_ids: (member.custom_role_ids || []).filter(id => id !== role.id),
        })),
      }),
      `${role.label} was deleted.`);
    return Boolean(deleted);
  }

  const saveRole = (role, permissions) => mutate(`/roles/${role.id}`, 'PUT', { permissions },
    current => {
      const outsideCatalog = role.permissions.filter(id => !current.permissions.some(permission => permission.id === id));
      return {
        ...current,
        roles: current.roles.map(item => item.id === role.id
          ? { ...item, permissions: [...permissions, ...outsideCatalog] }
          : item),
      };
    }, `${role.label} permissions updated.`);

  const createPermission = permission => mutate('/permissions', 'POST', permission,
    (current, { id }) => current.permissions.some(item => item.id === id) ? current : {
      ...current,
      permissions: [...current.permissions, { id, ...permission }].sort(byLabel),
    }, `${permission.label} is available to assign.`);

  return <PageShell className="access-page">
    <PageHeader title={pageTitle} description={pageDescription} />

    <PageCard className="access-workspace">
      {data && <div className="access-view-toolbar">
        <div className="access-tablist" role="tablist" aria-label="Permission assignment mode">
        {views.map(({ id, label }, index) => (
          <button key={id} id={`access-tab-${id}`} type="button" role="tab" aria-selected={view === id}
            aria-controls={`access-panel-${id}`} aria-disabled={busy || undefined} tabIndex={view === id ? 0 : -1}
            ref={node => { viewButtons.current[id] = node; }} onClick={() => goToView(id)}
            onKeyDown={event => handleViewKey(event, index)}>
            {label}
          </button>
        ))}
        </div>
        {view === 'role' ? (
          <div className="access-page-actions">
            <button type="button" className="access-secondary" disabled={busy}
              onClick={() => setPermissionCatalogOpen(true)}>
              <KeyRound aria-hidden="true" size={15} /> New Permission
            </button>
            <button type="button" className="access-header-action" disabled={busy}
              onClick={() => setCreateRoleOpen(true)}>
              <Plus aria-hidden="true" size={15} /> Create Role
            </button>
          </div>
        ) : canCreateMember ? (
          <Link to="/admin/members" state={{ openCreateMember: true }} className="access-header-action">
            <Plus aria-hidden="true" size={15} /> Add Member
          </Link>
        ) : null}
      </div>}

      {notice && <div className="mb-4">
        <StatusAlert
          variant={notice.error ? 'error' : 'success'}
          title={notice.error ? (data ? 'Could not save changes' : 'Could not load access settings') : 'Access settings updated'}
          description={notice.message}
          action={!data && <button type="button" className="access-link" onClick={() => {
            setNotice(null);
            setAttempt(value => value + 1);
          }}>Try again</button>}
        />
      </div>}

      {data ? <>
        <section id="access-panel-role" role="tabpanel" aria-labelledby="access-tab-role" hidden={view !== 'role'}>
          <RolesPanel data={data} busy={busy} create={createRole} save={saveRole} remove={deleteRole}
            goToTab={goToPermissionManagement} createOpen={createRoleOpen}
            onCreateOpen={() => setCreateRoleOpen(true)}
            onCreateClose={() => setCreateRoleOpen(false)} />
          <details ref={permissionCatalogRef} className="access-catalog-disclosure" open={permissionCatalogOpen}
            onToggle={event => setPermissionCatalogOpen(event.currentTarget.open)}>
            <summary>Permission catalog &amp; new permissions</summary>
            <PermissionsPanel data={data} busy={busy} create={createPermission} />
          </details>
        </section>
        <section id="access-panel-user" role="tabpanel" aria-labelledby="access-tab-user" hidden={view !== 'user'}>
          <MembersPanel data={data} busy={busy} save={saveMember} goToTab={goToPermissionManagement} />
        </section>
      </> : !notice && <div className="space-y-4 py-4" role="status" aria-busy="true">
        <span className="sr-only">Loading access settings</span>
        {[0, 1, 2].map(item => <Skeleton key={item} className="h-16 w-full" />)}
      </div>}
    </PageCard>
  </PageShell>;
}

export default function AccessManagement() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  if (isLoadingCurrentUser) return <PageSkeleton label="Checking administrator access" />;
  if (!currentUser) return <PageShell><PageError><Link className="access-link" to="/">Sign in</Link> to manage access.</PageError></PageShell>;
  if (currentUser.modules?.access_management !== true) return <p role="alert">Role management permission is required.</p>;
  return <Editor key={currentUser.id} currentUser={currentUser} />;
}
