import { useState } from 'react';
import { ChevronDown, KeyRound, Plus, Search, ShieldCheck, UserRound } from 'lucide-react';
import { describeAction, roleDescriptions } from './accessActions';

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

function Choices({ items, selected, onToggle }) {
  return <div className="access-choices">
    {items.map(({ id, label, description, source, disabled }) => (
      <label key={id} className="access-choice">
        <input type="checkbox" checked={selected.includes(id)} disabled={disabled}
          onChange={event => onToggle(id, event.target.checked)} />
        <span>
          <strong>{label}</strong>
          {description && <span className="access-muted">{description}</span>}
          {source && <span className="access-source">{source}</span>}
        </span>
      </label>
    ))}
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
const toggle = (items, id, checked) => checked ? [...items, id] : items.filter(item => item !== id);

function getPermissionChoice(permission) {
  const { label } = describeAction(permission.route);
  return { ...permission, description: permission.label === label ? '' : label };
}

export function MembersPanel({ data, busy, save, goToTab }) {
  const [search, setSearch] = useState('');
  const [memberId, setMemberId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const member = data.members.find(item => item.id === memberId);
  const members = data.members.filter(item => matches(`${item.name} ${item.email}`, search));
  const draft = drafts[memberId] || {};
  const currentRole = member?.standard_roles.length === 1 ? member.standard_roles[0] : '';
  const standardRole = draft.standard_role ?? currentRole;
  const roleChanged = Boolean(standardRole && standardRole !== currentRole);
  const customRoleIds = draft.custom_role_ids ?? member?.custom_role_ids ?? [];
  const directPermissions = draft.direct_permission_ids ?? member?.direct_permission_ids ?? [];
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

  const customRolesChanged = member && differs(member.custom_role_ids, customRoleIds);
  const permissionsChanged = member && differs(member.direct_permission_ids, directPermissions);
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

  async function submit(event) {
    event.preventDefault();
    const changes = {};
    if (roleChanged) changes.standard_role = standardRole;
    if (needsClassConfirmation) changes.membership_class_attended = draft.membership_class_attended;
    if (customRolesChanged) changes.custom_role_ids = customRoleIds;
    if (permissionsChanged) changes.direct_permission_ids = directPermissions;
    if (await save(member, changes)) reset();
  }

  return <div className="access-split">
    <section className="access-card" aria-labelledby="access-directory-title">
      <h3 id="access-directory-title">Find a member</h3>
      <label className="access-search">
        <Search aria-hidden="true" size={17} />
        <span className="sr-only">Search members by name or email</span>
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          placeholder="Search name or email" />
      </label>
      {members.length > 0 ? <ul className="access-list access-member-list" aria-label="Member accounts">
        {members.map(item => <li key={item.id}>
          <button type="button" aria-pressed={memberId === item.id} disabled={busy}
            onClick={() => setMemberId(item.id)}>
            <strong>{item.name}</strong>
            <span>{item.email}</span>
          </button>
        </li>)}
      </ul> : <p className="access-muted">
        {search.trim() ? 'No accounts match your search.' : 'There are no accounts available to edit.'}
      </p>}
    </section>

    <section className="access-card" aria-label="Member access editor">
      {member ? <form onSubmit={submit}>
        <fieldset disabled={busy} className="access-editor">
          <header className="access-editor-title">
            <span className="access-icon"><UserRound aria-hidden="true" size={20} /></span>
            <div>
              <h3>{member.name}</h3>
              <p className="access-muted">{member.email}</p>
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
            {needsClassConfirmation && <label className="access-choice">
              <input type="checkbox" required checked={Boolean(draft.membership_class_attended)}
                onChange={event => edit({ membership_class_attended: event.target.checked })} />
              <span>I confirm that this person attended the membership class.</span>
            </label>}
          </div>}

          <div className="access-editor-group">
            <GroupHeading title="Custom roles" description="Each role grants a set of permissions. You can assign more than one." />
            {data.roles.length ? <Choices items={data.roles.map(role => ({
              ...role,
              description: `${role.permissions.length} ${role.permissions.length === 1 ? 'permission' : 'permissions'}`,
              disabled: !role.assignable && !member.custom_role_ids.includes(role.id),
              source: !role.assignable && 'Only admins with all of this role’s permissions can assign it.',
            }))} selected={customRoleIds}
              onToggle={(id, checked) => edit({ custom_role_ids: toggle(customRoleIds, id, checked) })} />
              : <button type="button" className="access-link" onClick={() => goToTab('roles')}>Set up a custom role</button>}
          </div>

          <div className="access-editor-group">
            <GroupHeading title="Direct permissions" description="Check an action to grant it to this person. Access granted through a role is shown below each action." />
            {data.permissions.length ? <Choices items={data.permissions.map(permission => {
              const sources = inherited.get(permission.route);
              return { ...getPermissionChoice(permission), source: sources && `Through ${[...sources].join(', ')}` };
            })} selected={directPermissions}
              onToggle={(id, checked) => edit({ direct_permission_ids: toggle(directPermissions, id, checked) })} />
              : <button type="button" className="access-link" onClick={() => goToTab('permissions')}>Set up a permission</button>}
          </div>

          {dirty && <p className="access-save-hint access-muted">After saving, this person will need to sign in again.</p>}
          <SaveRow dirty={dirty} busy={busy} onReset={reset} label="Save member access" />
        </fieldset>
      </form> : <EmptyPanel icon={UserRound} title="Select a member">
        Choose an account to view and edit its roles and permissions.
      </EmptyPanel>}
    </section>
  </div>;
}

export function RolesPanel({ data, busy, create, save, goToTab }) {
  const [roleId, setRoleId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [name, setName] = useState('');
  const role = data.roles.find(item => item.id === roleId);
  const current = role?.permissions.filter(id => data.permissions.some(permission => permission.id === id)) || [];
  const selected = drafts[roleId] ?? current;
  const dirty = differs(current, selected);

  async function createRole(event) {
    event.preventDefault();
    const id = await create(name.trim());
    if (id) {
      setName('');
      setRoleId(id);
    }
  }

  async function updateRole(event) {
    event.preventDefault();
    if (await save(role, selected)) reset();
  }

  function reset() {
    setDrafts(currentDrafts => ({ ...currentDrafts, [roleId]: undefined }));
  }

  return <div className="access-split">
    <section className="access-card" aria-labelledby="access-roles-title">
      <h3 id="access-roles-title">Custom roles</h3>
      <p className="access-muted">Use roles to give the same access to several people.</p>
      {data.roles.length ? <ul className="access-list" aria-label="Custom roles">
        {data.roles.map(item => <li key={item.id}>
          <button type="button" aria-pressed={roleId === item.id} disabled={busy}
            onClick={() => setRoleId(item.id)}><strong>{item.label}</strong></button>
        </li>)}
      </ul> : <p className="access-muted">No custom roles yet.</p>}
      <form className="access-create" onSubmit={createRole}>
        <label className="access-label" htmlFor="new-role-name">New role name</label>
        <input className="access-input" id="new-role-name" value={name} maxLength={60} required
          placeholder="e.g. Attendance coordinator" onChange={event => setName(event.target.value)} disabled={busy} />
        <button type="submit" className="access-primary" disabled={busy || !name.trim()}>
          <Plus aria-hidden="true" size={16} /> Create role
        </button>
      </form>
    </section>

    <div className="access-stack">
      <section className="access-card" aria-label="Role permissions editor">
        {role ? <form onSubmit={updateRole}>
          <fieldset className="access-editor" disabled={busy || role.editable === false}>
            <header className="access-editor-title">
              <span className="access-icon"><ShieldCheck aria-hidden="true" size={20} /></span>
              <div>
                <h3>{role.label}</h3>
                <p className="access-muted">Changes apply to everyone assigned this role.</p>
                {role.editable === false && <p className="access-muted">This role is outside your editing permissions.</p>}
                {role.additions_allowed === false && <p className="access-muted">New permissions require a separate role. This role is assigned to a ministry or your account.</p>}
              </div>
            </header>
            <div className="access-editor-group">
              <GroupHeading title="Role permissions" description="Choose the actions this role can use." />
              {data.permissions.length ? <Choices items={data.permissions.map(permission => ({
                ...getPermissionChoice(permission),
                disabled: role.additions_allowed === false && !current.includes(permission.id),
              }))} selected={selected}
                onToggle={(id, checked) => setDrafts(currentDrafts => ({
                  ...currentDrafts,
                  [roleId]: toggle(selected, id, checked),
                }))} />
                : <button type="button" className="access-link" onClick={() => goToTab('permissions')}>Set up a permission</button>}
            </div>
            <SaveRow dirty={dirty} busy={busy} onReset={reset} label="Save role permissions" />
          </fieldset>
        </form> : <EmptyPanel icon={ShieldCheck} title="Choose a custom role">
          Select or create a role to manage the permissions it grants.
        </EmptyPanel>}
      </section>

      <section className="access-card" aria-labelledby="access-standard-roles-title">
        <h3 id="access-standard-roles-title">Standard roles</h3>
        <p className="access-muted">Assign these roles from Member access.</p>
        <dl className="access-definition-list">
          {data.standard_roles.map(item => <div key={item}><dt>{item}</dt><dd>{roleDescriptions[item]}</dd></div>)}
        </dl>
      </section>
    </div>
  </div>;
}

export function PermissionsPanel({ data, busy, create }) {
  const [route, setRoute] = useState('');
  const [name, setName] = useState('');
  const routesByGroup = Object.groupBy(data.routes, route => describeAction(route).group);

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
      <p className="access-muted">Grant these permissions through a role or directly to a member.</p>
      {data.permissions.length > 0 ? <ul className="access-definition-list">
        {data.permissions.map(permission => {
          const { group, label } = describeAction(permission.route);
          return <li key={permission.id}>
            <strong>{permission.label}</strong>
            <span>{group}{permission.label !== label && ` · ${label}`}</span>
          </li>;
        })}
      </ul> : <EmptyPanel icon={KeyRound} title="No permissions yet">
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
              {Object.entries(routesByGroup).map(([group, routes]) => <optgroup key={group} label={group}>
                {routes.map(item => <option key={item} value={item}>{describeAction(item).label}</option>)}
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
      {data.routes.length === 0 && <p className="access-muted">There are no actions available to add.</p>}
    </section>
  </div>;
}
