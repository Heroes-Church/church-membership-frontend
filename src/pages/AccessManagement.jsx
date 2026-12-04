import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, KeyRound, ShieldCheck, UsersRound } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { MembersPanel, PermissionsPanel, RolesPanel } from '../components/admin/AccessPanels';
import { apiRequest, getJson, getToken } from '../services/api';
import './AccessManagement.css';

const accessPath = '/api/v1/admin/access';

const tabs = [
  { id: 'members', label: 'Member access', icon: UsersRound },
  { id: 'roles', label: 'Roles', icon: ShieldCheck },
  { id: 'permissions', label: 'Permissions', icon: KeyRound },
];

const byLabel = (first, second) => first.label.localeCompare(second.label);

function Editor() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('members');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const tabButtons = useRef({});
  const token = getToken();

  useEffect(() => {
    let active = true;
    getJson(accessPath, { token }).then(catalog => {
      if (active) setData(catalog);
    }).catch(error => {
      if (active) setNotice({ error: true, message: error.message });
    });
    return () => { active = false; };
  }, [attempt, token]);

  function goToTab(id, focus = false) {
    if (tab === id || busy) return;
    setTab(id);
    setNotice(null);
    if (focus) tabButtons.current[id]?.focus();
  }

  function handleTabKey(event, index) {
    let next;
    if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    goToTab(tabs[next].id, true);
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
      (current, { id }) => ({ ...current, roles: [...current.roles, { id, label, permissions: [], assignable: true }].sort(byLabel) }),
      `${label} was created. Choose the permissions it should grant.`);
    return role?.id;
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

  return <div className="access-page">
    <header className="access-intro">
      <span className="access-icon access-icon-large"><ShieldCheck aria-hidden="true" size={25} /></span>
      <div>
        <h2>Manage church access</h2>
        <p>Choose what each person can see and do in the church system.</p>
      </div>
    </header>

    {data && <div className="access-tablist" role="tablist" aria-label="Access settings">
      {tabs.map(({ id, label, icon: Icon }, index) => (
        <button key={id} id={`access-tab-${id}`} type="button" role="tab" aria-selected={tab === id}
          aria-controls={`access-panel-${id}`} aria-disabled={busy || undefined} tabIndex={tab === id ? 0 : -1}
          ref={node => { tabButtons.current[id] = node; }} onClick={() => goToTab(id)}
          onKeyDown={event => handleTabKey(event, index)}>
          <Icon aria-hidden="true" size={18} />{label}
        </button>
      ))}
    </div>}

    {notice && <div className={`access-notice ${notice.error ? 'access-notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>
      {notice.error ? <CircleAlert aria-hidden="true" size={18} /> : <CircleCheck aria-hidden="true" size={18} />}
      <span>{notice.message}</span>
      {!data && <button type="button" className="access-link" onClick={() => {
        setNotice(null);
        setAttempt(value => value + 1);
      }}>Try again</button>}
    </div>}

    {data ? tabs.map(({ id }) => (
      <section key={id} id={`access-panel-${id}`} role="tabpanel" aria-labelledby={`access-tab-${id}`} hidden={tab !== id}>
        {id === 'members' && <MembersPanel data={data} busy={busy} save={saveMember} goToTab={target => goToTab(target, true)} />}
        {id === 'roles' && <RolesPanel data={data} busy={busy} create={createRole} save={saveRole} goToTab={target => goToTab(target, true)} />}
        {id === 'permissions' && <PermissionsPanel data={data} busy={busy} create={createPermission} />}
      </section>
    )) : !notice && <p className="access-muted" role="status">Loading access settings…</p>}
  </div>;
}

export default function AccessManagement() {
  const { currentUser, isLoadingCurrentUser } = useOutletContext();
  if (isLoadingCurrentUser) return <p role="status">Checking access…</p>;
  if (!currentUser) return <p role="alert"><Link className="access-link" to="/">Sign in</Link> to manage access.</p>;
  if (currentUser.modules?.access_management !== true) return <p role="alert">Role management permission is required.</p>;
  return <Editor key={currentUser.id} />;
}
