import { useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound, Mail, Pencil, Plus, Search, ShieldCheck, Trash2, UserRound, X } from 'lucide-react';
import AlertDialog from '../common/AlertDialog';
import SideDrawer from '../common/SideDrawer';
import StatusAlert from '../common/StatusAlert';
import { describeAction, describePermission, roleDescriptions } from './accessActions';

function GroupHeading({ title, description }) {
  return <div className="access-group-heading">
    <h4>{title}</h4>
    {description && <p>{description}</p>}
  </div>;
}

function EmptyPanel({ icon: Icon, title, children }) {
  return <div className="access-empty">
    <span className="access-icon"><Icon aria-hidden="true" size={22} /></span>
    <h3>{title}</h3>
    <p>{children}</p>
  </div>;
}

function ChoiceRow({ id, label, description, source, disabled, selected, onToggle, compact = false }) {
  return <label className={`access-choice${compact ? ' access-permission-choice' : ''}`}>
    <input className="access-check-input" type="checkbox" checked={selected.includes(id)} disabled={disabled}
      onChange={event => onToggle(id, event.target.checked)} />
    <span className="access-check-indicator" aria-hidden="true" />
    <span>
      <strong>{label}</strong>
      {description && <span className="access-muted">{description}</span>}
      {source && <span className="access-source">{source}</span>}
    </span>
  </label>;
}

function Choices({ items, selected, onToggle }) {
  return <div className="access-choices">
    {items.map(item => <ChoiceRow key={item.id} {...item} selected={selected} onToggle={onToggle} />)}
  </div>;
}

function groupPermissions(items) {
  const groups = new Map();
  for (const item of items) {
    const group = item.group || describePermission(item).group;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
  }
  return [...groups];
}

function PermissionChoices({ items, selected, onToggle, onToggleGroup }) {
  return <div className="access-permission-groups">
    {groupPermissions(items).map(([group, permissions]) => {
      const available = permissions.filter(item => !item.disabled);
      const selectedCount = available.filter(item => selected.includes(item.id)).length;
      const allSelected = available.length > 0 && selectedCount === available.length;
      const partiallySelected = selectedCount > 0 && !allSelected;

      return <section className="access-permission-category" key={group}>
        <header className="access-permission-group-header">
          <h5>
            <label className="access-permission-category-toggle">
              <input className="access-check-input" type="checkbox" checked={allSelected}
                disabled={!available.length} aria-label={`Select all ${group} permissions`}
                ref={node => {
                  if (node) node.indeterminate = partiallySelected;
                }}
                onChange={event => onToggleGroup?.(available, event.target.checked)} />
              <span className="access-check-indicator" aria-hidden="true" />
              <span>{group}</span>
            </label>
          </h5>
        </header>
        <div className="access-permission-options">
          {permissions.map(item => <ChoiceRow key={item.id} {...item} compact selected={selected} onToggle={onToggle} />)}
        </div>
      </section>;
    })}
  </div>;
}

function SaveRow({ dirty, busy, onReset, label }) {
  return <div className="access-save-row">
    {dirty && <button className="access-secondary" type="button" onClick={onReset}>Reset changes</button>}
    <button className="access-primary" type="submit" disabled={!dirty || busy}>
      {busy ? 'Saving…' : label}
    </button>
  </div>;
}

const matches = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());
const differs = (current, next) => current.length !== next.length || next.some(id => !current.includes(id));
const toggle = (items, id, checked) => checked ? [...new Set([...items, id])] : items.filter(item => item !== id);
const accountStatusLabels = {
  active: 'Active',
  pending: 'Pending activation',
  unverified: 'Unverified',
  inactive: 'Inactive',
};

function formatJoinedDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).format(date);
}

function getPermissionChoice(permission) {
  return { ...permission, ...describePermission(permission) };
}

export function MembersPanel({ data, busy, save, goToTab }) {
  const [search, setSearch] = useState('');
  const [memberId, setMemberId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drafts, setDrafts] = useState({});
  const member = data.members.find(item => item.id === memberId);
  const members = data.members.filter(item => matches(`${item.name} ${item.email}`, search));
  const draft = drafts[memberId] || {};
  const memberStandardRoles = member?.standard_roles ?? [];
  const memberCustomRoleIds = member?.custom_role_ids ?? [];
  const memberDirectPermissions = member?.direct_permission_ids ?? [];
  const currentRole = memberStandardRoles.length === 1 ? memberStandardRoles[0] : '';
  const standardRole = draft.standard_role ?? currentRole;
  const roleChanged = Boolean(standardRole && standardRole !== currentRole);
  const customRoleIds = draft.custom_role_ids ?? memberCustomRoleIds;
  const directPermissions = draft.direct_permission_ids ?? memberDirectPermissions;
  const canChangeToMemberOrLeader = member?.email_verified && member?.has_member_profile;
  const needsClassConfirmation = roleChanged && standardRole === 'Member';
  const customRoles = data.roles.filter(role => customRoleIds.includes(role.id));
  const catalogById = new Map(data.permissions.map(permission => [permission.id, permission.route]));
  const inherited = new Map();
  for (const role of customRoles) {
    for (const id of role.permissions) {
      const route = catalogById.get(id);
      if (route) inherited.set(route, (inherited.get(route) || new Set()).add(role.label));
    }
  }

  const customRolesChanged = member && differs(memberCustomRoleIds, customRoleIds);
  const permissionsChanged = member && differs(memberDirectPermissions, directPermissions);
  const dirty = roleChanged || customRolesChanged || permissionsChanged;

  function edit(changes) {
    setDrafts(current => ({ ...current, [memberId]: { ...current[memberId], ...changes } }));
  }

  function reset() {
    setDrafts(current => {
      const remaining = { ...current };
      delete remaining[memberId];
      return remaining;
    });
  }

  function getChanges() {
    const changes = {};
    if (roleChanged) changes.standard_role = standardRole;
    if (needsClassConfirmation) changes.membership_class_attended = draft.membership_class_attended;
    if (customRolesChanged) changes.custom_role_ids = customRoleIds;
    if (permissionsChanged) changes.direct_permission_ids = directPermissions;
    return changes;
  }

  function submit(event) {
    event.preventDefault();
    setConfirmOpen(true);
  }

  async function confirmSave() {
    if (!member) return false;
    const saved = await save(member, getChanges());
    if (!saved) {
      setConfirmOpen(false);
      return true;
    }
    reset();
    return true;
  }

  return <div className="access-stack">
    <section className="access-card" aria-label="Member access">
      <div className="access-member-toolbar">
        <label className="access-search">
          <Search aria-hidden="true" size={16} />
          <span className="sr-only">Search users by name or email</span>
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            placeholder="Search users..." />
        </label>
        <span className="access-count">{members.length} {members.length === 1 ? 'user' : 'users'}</span>
      </div>
      {members.length > 0 ? <div className="access-table-wrap access-member-list" role="region"
        aria-label="Member access table" tabIndex={0}>
        <table className="access-table access-members-table">
          <thead><tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Role</th>
            <th scope="col">Status</th>
            <th scope="col">Joined</th>
            <th scope="col">Actions</th>
          </tr></thead>
          <tbody>{members.map(item => {
            const roles = [
              ...(item.standard_roles || []),
              ...data.roles.filter(role => (item.custom_role_ids || []).includes(role.id)).map(role => role.label),
            ];
            const statusClass = accountStatusLabels[item.account_status] ? item.account_status : 'unknown';
            return <tr key={item.id} className={memberId === item.id ? 'is-selected' : undefined}>
              <th scope="row">
                <button type="button" className="access-table-name" onClick={() => setMemberId(item.id)}>
                  {item.name || 'Unnamed account'}
                </button>
              </th>
              <td className="access-member-email">{item.email || 'Not provided'}</td>
              <td><div className="access-table-badges">
                {roles.length ? roles.map(role => <span className="access-table-badge" key={role}>{role}</span>)
                  : <span className="access-muted">No role assigned</span>}
              </div></td>
              <td><span className={`access-account-status is-${statusClass}`}>
                {accountStatusLabels[item.account_status] || 'Unknown'}
              </span></td>
              <td className="access-member-joined">{formatJoinedDate(item.joined_at)}</td>
              <td>
                <div className="access-row-actions">
                  <button type="button" className="access-row-icon-action"
                    aria-label={`Manage access for ${item.name || item.email}`}
                    title="Manage access" aria-pressed={memberId === item.id}
                    disabled={busy} onClick={() => setMemberId(item.id)}>
                    <Pencil aria-hidden="true" size={14} />
                  </button>
                  {item.email && <a className="access-row-icon-action" href={`mailto:${item.email}`}
                    aria-label={`Email ${item.name || item.email}`} title="Email user">
                    <Mail aria-hidden="true" size={14} />
                  </a>}
                </div>
              </td>
            </tr>;
          })}</tbody>
        </table>
      </div> : <p className="access-muted">
        {search.trim() ? 'No accounts match your search.' : 'There are no accounts available to edit.'}
      </p>}
    </section>

    <SideDrawer
      open={Boolean(member)}
      title={member?.name || 'Member access'}
      description="Review account information, roles, and permissions."
      onClose={() => setMemberId(null)}
      size="wide"
    >
      {member && <>
        <StatusAlert
          variant="info"
          title="Account overview"
          description="Changes to access take effect after this person signs in again."
        />
        <dl className="access-member-summary mt-5">
          <div><dt>Email address</dt><dd>{member.email || 'Not provided'}</dd></div>
          <div><dt>Email verification</dt><dd>{member.email_verified ? 'Verified' : 'Not verified'}</dd></div>
          <div><dt>Member profile</dt><dd>{member.has_member_profile ? 'Linked' : 'Not linked'}</dd></div>
          <div><dt>Assigned roles</dt><dd>
            {[...(member.standard_roles || []),
              ...data.roles.filter(role => (member.custom_role_ids || []).includes(role.id)).map(role => role.label)]
              .join(', ') || 'No roles assigned'}
          </dd></div>
        </dl>

        <form className="mt-6" onSubmit={submit}>
          <fieldset disabled={busy} className="access-editor">
            <header className="access-editor-title">
              <span className="access-icon"><UserRound aria-hidden="true" size={20} /></span>
              <div>
                <h3>Access settings</h3>
                <p className="access-muted">Adjust this person’s standard role, custom roles, or direct permissions.</p>
              </div>
            </header>
          {data.standard_roles.length > 0 && <div className="access-editor-group">
            <label className="access-label" htmlFor="member-main-role">Main role</label>
            <p className="access-muted" id="member-main-role-help">
              {member.standard_roles.length > 1
                ? `Current roles: ${member.standard_roles.join(', ')}. Select a main role to replace them.`
                : 'Choose the standard role that fits this person’s membership.'}
            </p>
            <div className="access-select">
              <select id="member-main-role" value={standardRole} aria-describedby="member-main-role-help"
                onChange={event => edit({ standard_role: event.target.value, membership_class_attended: false })}>
                <option value="">Choose a main role</option>
                {data.standard_roles.map(role => <option key={role} value={role}
                  disabled={role !== 'Guest' && role !== currentRole && !canChangeToMemberOrLeader}>{role}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={16} />
            </div>
            {!canChangeToMemberOrLeader && <p className="access-muted">
              A verified email and a member profile are required to change the main role to Member or Leader.
            </p>}
            {needsClassConfirmation &&             <label className="access-choice">
              <input className="access-check-input" type="checkbox" required checked={Boolean(draft.membership_class_attended)}
                onChange={event => edit({ membership_class_attended: event.target.checked })} />
              <span className="access-check-indicator" aria-hidden="true" />
              <span>I confirm that this person attended the membership class.</span>
            </label>}
          </div>}

          <div className="access-editor-group">
            <GroupHeading title="Custom roles" description="Each role grants a set of permissions. You can assign more than one." />
            {data.roles.some(role => !role.system) ? <Choices items={data.roles.filter(role => !role.system).map(role => ({
              ...role,
              description: `${role.permissions.length} ${role.permissions.length === 1 ? 'permission' : 'permissions'}`,
              disabled: !role.assignable && !member.custom_role_ids.includes(role.id),
              source: !role.assignable && 'Only admins with all of this role’s permissions can assign it.',
            }))} selected={customRoleIds}
              onToggle={(id, checked) => edit({ custom_role_ids: toggle(customRoleIds, id, checked) })} />
              : <button type="button" className="access-link" onClick={() => {
                  setMemberId(null);
                  goToTab('roles');
                }}>Set up a custom role</button>}
          </div>

          <div className="access-editor-group">
            <GroupHeading title="Direct permissions" description="Check an action to grant it to this person. Access granted through a role is shown below each action." />
            {data.permissions.length ? <PermissionChoices items={data.permissions.map(permission => {
              const sources = inherited.get(permission.route);
              return { ...getPermissionChoice(permission), source: sources && `Through ${[...sources].join(', ')}` };
            })} selected={directPermissions}
              onToggle={(id, checked) => edit({ direct_permission_ids: toggle(directPermissions, id, checked) })}
              onToggleGroup={(permissions, checked) => {
                const ids = permissions.map(item => item.id);
                edit({
                  direct_permission_ids: checked
                    ? [...new Set([...directPermissions, ...ids])]
                    : directPermissions.filter(id => !ids.includes(id)),
                });
              }} />
              : <button type="button" className="access-link" onClick={() => {
                  setMemberId(null);
                  goToTab('permissions');
                }}>Set up a permission</button>}
          </div>

          {dirty && <p className="access-save-hint access-muted">After saving, this person will need to sign in again.</p>}
          <SaveRow dirty={dirty} busy={busy} onReset={reset} label="Save member access" />
          </fieldset>
        </form>
      </>}
    </SideDrawer>
    <AlertDialog
      open={confirmOpen}
      onClose={() => setConfirmOpen(false)}
      onConfirm={confirmSave}
      title="Apply access changes?"
      description={`This will update the roles and permissions for ${member?.name || 'this account'}. They will need to sign in again before the new access takes effect.`}
      confirmLabel="Apply changes"
    />
  </div>;
}

export function RolesPanel({ data, busy, create, save, remove, goToTab, createOpen, onCreateOpen, onCreateClose }) {
  const [roleId, setRoleId] = useState(
    data.roles.find(item => item.editable !== false)?.id ?? data.roles[0]?.id ?? null,
  );
  const [drafts, setDrafts] = useState({});
  const [name, setName] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const createDialogRef = useRef(null);
  const createNameRef = useRef(null);
  const role = data.roles.find(item => item.id === roleId)
    ?? data.roles.find(item => item.editable !== false)
    ?? data.roles[0]
    ?? null;
  const activeRoleId = role?.id ?? null;
  const permissionCatalog = role?.permission_details || data.permissions;
  const current = role?.permissions.filter(id => permissionCatalog.some(permission => permission.id === id)) || [];
  const selected = drafts[activeRoleId] ?? current;
  const dirty = differs(current, selected);
  const canDeleteRole = Boolean(role && !role.system && role.deletable !== false && role.editable !== false);
  const assignedUserCount = role
    ? data.members.filter(item => (item.custom_role_ids || []).includes(role.id)).length
    : 0;
  const selectablePermissionIds = permissionCatalog
    .filter(permission => role?.additions_allowed !== false || current.includes(permission.id))
    .map(permission => permission.id);
  const allPermissionsSelected = selectablePermissionIds.length > 0
    && selectablePermissionIds.every(id => selected.includes(id));

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return undefined;
    if (createOpen && !dialog.open) {
      dialog.showModal();
      createNameRef.current?.focus();
    } else if (!createOpen && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [createOpen]);

  function toggleAllPermissions(checked) {
    setDrafts(currentDrafts => {
      const currentSelection = currentDrafts[activeRoleId] ?? current;
      const selectable = new Set(selectablePermissionIds);
      const retained = currentSelection.filter(id => !selectable.has(id));
      return {
        ...currentDrafts,
        [activeRoleId]: checked
          ? [...new Set([...retained, ...selectablePermissionIds])]
          : retained,
      };
    });
  }

  async function createRole(event) {
    event.preventDefault();
    const id = await create(name.trim());
    if (id) {
      setName('');
      setRoleId(id);
      onCreateClose();
    }
  }

  async function updateRole(event) {
    event.preventDefault();
    setConfirmOpen(true);
  }

  async function confirmSave() {
    if (!role) return false;
    const saved = await save(role, selected);
    if (!saved) {
      setConfirmOpen(false);
      return true;
    }
    reset();
    return true;
  }

  async function confirmDelete() {
    if (!role || !remove) return false;
    const deletedId = role.id;
    const deleted = await remove(role);
    if (!deleted) {
      setDeleteConfirmOpen(false);
      return true;
    }
    const remaining = data.roles.filter(item => item.id !== deletedId);
    const nextRole = remaining.find(item => item.editable !== false) ?? remaining[0] ?? null;
    setRoleId(nextRole?.id ?? null);
    setDrafts(currentDrafts => {
      const next = { ...currentDrafts };
      delete next[deletedId];
      return next;
    });
    return true;
  }

  function reset() {
    setDrafts(currentDrafts => ({ ...currentDrafts, [activeRoleId]: undefined }));
  }

  return <div className="access-stack">
    {createOpen && <dialog ref={createDialogRef} className="access-create-dialog"
      aria-labelledby="access-create-role-title" aria-describedby="access-create-role-description"
      onCancel={event => {
        event.preventDefault();
        onCreateClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) onCreateClose();
      }}>
      <div className="access-create-dialog-content">
        <header>
          <div>
            <h2 id="access-create-role-title">Create a role</h2>
            <p id="access-create-role-description" className="access-muted">
              Create a custom role, then choose its permissions from the categorized list.
            </p>
          </div>
          <button type="button" className="access-dialog-close" aria-label="Close create role dialog"
            onClick={onCreateClose}><X aria-hidden="true" size={18} /></button>
        </header>
        <form onSubmit={createRole}>
          <fieldset className="access-dialog-fields" disabled={busy}>
            <label className="access-label" htmlFor="new-role-name">Role name</label>
            <input ref={createNameRef} className="access-input" id="new-role-name" value={name} maxLength={60} required
              placeholder="e.g. Attendance coordinator" onChange={event => setName(event.target.value)} />
            <p className="access-muted">
              Built-in roles (Admin, Guest, Member, and Leader) are protected. Give this custom role a different name.
            </p>
          </fieldset>
          <footer className="access-dialog-actions">
            <button type="button" className="access-secondary" onClick={onCreateClose} disabled={busy}>Cancel</button>
            <button type="submit" className="access-primary" disabled={busy || !name.trim()}>
              <Plus aria-hidden="true" size={16} /> {busy ? 'Creating…' : 'Create role'}
            </button>
          </footer>
        </form>
      </div>
    </dialog>}

    <section className="access-card" aria-label="Role permissions editor">
      {role && <>
        <div className="access-role-switcher">
          <label className="access-label" htmlFor="access-role-picker">Select role</label>
          <div className="access-select">
            <select id="access-role-picker" value={String(role.id)} disabled={busy}
              onChange={event => {
                const nextRole = data.roles.find(item => String(item.id) === event.target.value);
                setRoleId(nextRole?.id ?? null);
              }}>
              {data.roles.map(item => <option key={item.id} value={String(item.id)}>{item.label}</option>)}
            </select>
            <ChevronDown aria-hidden="true" size={16} />
          </div>
        </div>
        <form onSubmit={updateRole}>
          <div className="access-editor">
            <header className="access-role-header">
              <div>
                <div className="access-role-title">
                  <h3>{role.label}</h3>
                  <span className="access-role-type">
                    {role.editable === false ? 'System' : 'Custom'}
                  </span>
                </div>
                <p className="access-muted">Access to the modules and actions assigned to this role.</p>
                {role.system && <p className="access-muted">
                  Built-in role permissions are read-only.{' '}
                  <button type="button" className="access-link" disabled={busy} onClick={onCreateOpen}>Create a custom role</button>
                  {' '}to choose editable permissions.
                </p>}
                {role.editable === false && !role.system && <p className="access-muted">This role is outside your editing permissions.</p>}
                {role.additions_allowed === false && !role.system && <p className="access-muted">New permissions require a separate role. This role is assigned to a ministry or your account.</p>}
              </div>
              <div className="access-permission-toolbar">
                <label className="access-select-all">
                  <input className="access-check-input" type="checkbox"
                    disabled={busy || role.editable === false}
                    checked={allPermissionsSelected}
                    onChange={event => toggleAllPermissions(event.target.checked)} />
                  <span className="access-check-indicator" aria-hidden="true" />
                  <span>Select all</span>
                </label>
                {dirty && <button className="access-secondary" type="button" disabled={busy || role.editable === false} onClick={reset}>Reset</button>}
                {!role.system && remove && (
                  <button
                    className="access-danger"
                    type="button"
                    disabled={busy || !canDeleteRole}
                    title={canDeleteRole ? `Delete ${role.label}` : 'This role cannot be deleted while assigned to a ministry, your account, or outside your permissions.'}
                    onClick={() => setDeleteConfirmOpen(true)}
                  >
                    <Trash2 aria-hidden="true" size={14} /> Delete role
                  </button>
                )}
                <button className="access-primary" type="submit" disabled={!dirty || busy || role.editable === false}>
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </header>
            <div className="access-role-categories" aria-label="Role permissions">
              {permissionCatalog.length ? <fieldset disabled={busy || role.editable === false}>
                <PermissionChoices items={permissionCatalog.map(permission => ({
                  ...getPermissionChoice(permission),
                  disabled: role.additions_allowed === false && !current.includes(permission.id),
                }))} selected={selected}
                  onToggle={(id, checked) => setDrafts(currentDrafts => ({
                    ...currentDrafts,
                    [activeRoleId]: toggle(selected, id, checked),
                  }))}
                  onToggleGroup={(permissions, checked) => setDrafts(currentDrafts => {
                    const nextSelection = new Set(currentDrafts[activeRoleId] ?? current);
                    permissions.forEach(permission => {
                      if (checked) nextSelection.add(permission.id);
                      else nextSelection.delete(permission.id);
                    });
                    return { ...currentDrafts, [activeRoleId]: [...nextSelection] };
                  })} />
              </fieldset>
                : <button type="button" className="access-link" disabled={busy} onClick={() => goToTab('permissions')}>Set up a permission</button>}
            </div>
          </div>
        </form>
      </>}
      {!role && <EmptyPanel icon={ShieldCheck} title="No custom roles">
        Create a role to manage the permissions it grants.
      </EmptyPanel>}
    </section>

    <details className="access-standard-role-details">
      <summary>Standard role descriptions</summary>
      <section className="access-card" aria-labelledby="access-standard-roles-title">
        <h3 id="access-standard-roles-title">Standard roles</h3>
        <p className="access-muted">Assign these roles from By User.</p>
        <div className="access-table-wrap" role="region" aria-label="Standard roles table" tabIndex={0}>
          <table className="access-table access-standard-roles-table">
            <thead><tr><th scope="col">Role</th><th scope="col">Description</th></tr></thead>
            <tbody>{data.standard_roles.map(item => <tr key={item}>
              <th scope="row">{item}</th><td>{roleDescriptions[item]}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
    </details>
    <AlertDialog
      open={confirmOpen}
      onClose={() => setConfirmOpen(false)}
      onConfirm={confirmSave}
      title="Update this role’s permissions?"
      description={`This will change the access granted to everyone assigned ${role?.label || 'this role'}.`}
      confirmLabel="Update permissions"
    />
    <AlertDialog
      open={deleteConfirmOpen}
      onClose={() => setDeleteConfirmOpen(false)}
      onConfirm={confirmDelete}
      variant="destructive"
      title={`Delete ${role?.label || 'this role'}?`}
      description={assignedUserCount > 0
        ? `This will permanently delete ${role?.label || 'this role'}. ${assignedUserCount} assigned ${assignedUserCount === 1 ? 'user' : 'users'} will lose the permissions granted by this role and will need to sign in again.`
        : `This will permanently delete ${role?.label || 'this role'}. This action cannot be undone.`}
      confirmLabel="Delete role"
    />
  </div>;
}

export function PermissionsPanel({ data, busy, create }) {
  const [route, setRoute] = useState('');
  const [name, setName] = useState('');
  const routesByGroup = groupPermissions(data.routes.map(route => ({ route })));

  async function submit(event) {
    event.preventDefault();
    if (await create({ label: name.trim(), route })) {
      setName('');
      setRoute('');
    }
  }

  return <div className="access-split access-split-permissions">
    <section className="access-card" aria-labelledby="access-permissions-title">
      <h3 id="access-permissions-title">Available permissions</h3>
      <p className="access-muted">
        Grant these permissions through a role or directly to a member. New pages appear here after their API actions are registered with access checks.
      </p>
      {data.permissions.length > 0 ? <div className="access-permission-catalog" role="region"
        aria-label="Available permissions">
        {groupPermissions(data.permissions).map(([group, permissions]) => <section
          className="access-permission-category" key={group}>
          <header>
            <h4>{group}</h4>
            <span className="access-count">{permissions.length}</span>
          </header>
          <table className="access-table access-permission-category-table">
            <thead><tr><th scope="col">Permission</th><th scope="col">Action</th></tr></thead>
            <tbody>{permissions.map(permission => <tr key={permission.id}>
              <th scope="row">{permission.label}</th>
              <td>{describeAction(permission.route).label}</td>
            </tr>)}</tbody>
          </table>
        </section>)}
      </div> : <EmptyPanel icon={KeyRound} title="No permissions yet">
        Create a permission to make an action available for assignment.
      </EmptyPanel>}
    </section>

    <section className="access-card" aria-labelledby="access-create-permission-title">
      <h3 id="access-create-permission-title">Create a permission</h3>
      <p className="access-muted">Choose an action and give the permission a name people will recognize.</p>
      <form className="access-create" onSubmit={submit}>
        <fieldset className="access-fields" disabled={busy || data.routes.length === 0}>
          <label className="access-label" htmlFor="permission-action">Allowed action</label>
          <div className="access-select">
            <select id="permission-action" value={route} required onChange={event => {
              setRoute(event.target.value);
              if (!name.trim() || name === describeAction(route).label) {
                const action = describeAction(event.target.value);
                setName(action.group === 'Other actions' ? '' : action.label);
              }
            }}>
              <option value="">Choose an action</option>
              {routesByGroup.map(([group, routes]) => <optgroup key={group} label={group}>
                {routes.map(item => <option key={item.route} value={item.route}>{describeAction(item.route).label}</option>)}
              </optgroup>)}
            </select>
            <ChevronDown aria-hidden="true" size={16} />
          </div>
          <label className="access-label" htmlFor="new-permission-name">Permission name</label>
          <input className="access-input" id="new-permission-name" value={name} maxLength={60} required
            placeholder="e.g. View the member directory" onChange={event => setName(event.target.value)} />
          <button type="submit" className="access-primary" disabled={!route || !name.trim()}>
            <Plus aria-hidden="true" size={16} /> Create permission
          </button>
        </fieldset>
      </form>
      {data.routes.length === 0 && <p className="access-muted">
        There are no actions available. Register an API route with an access rule before creating a permission for it.
      </p>}
    </section>
  </div>;
}
