import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, Plus, UsersRound } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { EnrollmentButton, EnrollmentDialog, EnrollmentForm, EnrollmentPagination, RequestError } from '../components/admin/EnrollmentControls';
import { useEnrollmentRequest } from '../components/admin/useEnrollmentRequest';

import { CollectionState, MinistryGrid, MinistryIcon, MinistryIdentity, MinistryMetrics, SearchField, StatusBadge, ViewToggle, ministryControl, ministryFocus } from '../components/admin/MinistryViews';

const base = '/api/v1/ministries';
const directory = '/admin/ministries';
const panel = 'min-w-0 space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5';
const section = 'min-w-0 space-y-5';
const dateField = (name, label, initial) => ({ name, label, initial: initial ?? '', type: 'date', required: true });
const statuses = ['pending', 'accepted', 'declined', 'withdrawn'];
const displayName = (member) => member ? [member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ') : 'Unavailable';
const save = (path, method, body) => apiRequest(path, { method, body });
const capability = (caps, action) => Boolean(caps?.['ministries.' + action]);

function Collection({ path, refresh, filters, label, toolbar, grid, empty, header, children }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const params = new URLSearchParams({ page, ...(search ? { q: search } : {}), ...(status ? { status } : {}) });
  const result = useEnrollmentRequest(query.trim() === search ? path + '?' + params : null, refresh + ':' + retry);
  const response = result?.response;
  const meta = response?.meta ?? response;

  return <div className="@container min-w-0 space-y-4">
    {header?.(response)}
    {(label || filters || toolbar) && <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-3">
      {label && <div className="min-w-0 flex-[1_1_12rem]"><SearchField label={label} value={query}
        onChange={(value) => { setQuery(value); setPage(1); }} /></div>}
      {filters && <label className="min-w-0 max-w-full text-sm font-medium text-slate-700">Status
        <select className={ministryControl + ' mt-1 block max-w-full capitalize'} value={status}
          onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {filters.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>}
      {toolbar}
    </div>}
    {!result && <CollectionState loading grid={grid} />}
    {result?.error && <div className={panel}><RequestError error={result.error} />
      {![401, 403, 404].includes(result.error.status) && <EnrollmentButton onClick={() => setRetry((value) => value + 1)}>Try again</EnrollmentButton>}
    </div>}
    {response && <p className="text-sm text-slate-600" role="status">{meta.total} matching {meta.total === 1 ? 'record' : 'records'}</p>}
    {response?.data.length === 0 && <CollectionState empty={empty} filtered={Boolean(search || status)} />}
    {response?.data.length > 0 && children(response.data)}
    <EnrollmentPagination page={page} meta={meta} onPage={setPage} />
  </div>;
}

function Picker({ path, roles, onSelect }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const result = useEnrollmentRequest(search ? path + '?' + new URLSearchParams({ q: search }) : null);
  const members = roles ? result?.response?.data.users : result?.response?.data;

  return <div className="space-y-3">
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); if (query.trim().length >= 2) setSearch(query.trim()); }}>
      <SearchField label={roles ? 'Find an eligible account by name' : 'Find a member by name'} value={query} onChange={setQuery} />
      <EnrollmentButton type="submit" disabled={query.trim().length < 2}>Search</EnrollmentButton>
    </form>
    {search && !result && <p role="status">Searching…</p>}
    <RequestError error={result?.error} />
    {members?.length === 0 && <p>No eligible accounts or profiles match.</p>}
    {roles && result?.response?.data.roles.length === 0 && <p>No delegable custom roles are available. Create a ministry role in Roles &amp; Permissions.</p>}
    {members?.map((member) => <div className="flex flex-wrap items-center gap-2" key={member.id}>
      <span>{member.name ?? displayName(member)} (#{member.id})</span>
      <EnrollmentButton onClick={() => onSelect(member, result.response.data.roles)}>Select</EnrollmentButton>
    </div>)}
  </div>;
}

function ActionDialog({ action, onClose, onSaved }) {
  const [selection, setSelection] = useState(null);
  const fields = action.fields ?? [];
  const selectedFields = action.roles && selection ? [...fields, {
    name: 'role_id', label: 'Custom role', required: true,
    options: selection.roles.map((role) => ({ value: role.id, text: role.name })),
  }] : fields;

  return <EnrollmentDialog title={action.title} onClose={onClose}>
    {action.picker && !selection && <Picker path={action.picker} roles={action.roles}
      onSelect={(member, roles) => setSelection({ member, roles })} />}
    {(!action.picker || selection) && <EnrollmentForm label={action.submit ?? 'Save'} fields={selectedFields}
      formClassName="space-y-4 rounded-xl bg-white text-sm text-slate-700"
      columnsClassName="grid gap-4"
      save={async (values) => {
        const body = selection ? { ...values, [action.roles ? 'user_id' : 'member_id']: selection.member.id } : values;
        if (!body.joined_at) delete body.joined_at;
        await save(action.path, action.method, action.method === 'DELETE' ? undefined : action.body ?? body);
        return { data: null };
      }} onCancel={onClose} onSaved={onSaved}>
      {selection && <p>Selected {selection.member.name ?? displayName(selection.member)} (#{selection.member.id}).</p>}
      {action.message && <p>{action.message}</p>}
    </EnrollmentForm>}
  </EnrollmentDialog>;
}

const ministryFields = (record) => [
  { name: 'name', label: 'Ministry name', required: true, maxLength: 150, initial: record?.name, placeholder: 'Enter a ministry name' },
  { name: 'description', label: 'Description', type: 'textarea', rows: 4, maxLength: 500, initial: record?.description ?? '', placeholder: 'Describe the team and what it does' },
];
const roleField = (initial) => ({ name: 'role', label: 'Participation role', maxLength: 100, initial: initial ?? '' });

function RecordsTable({ rows, columns }) {
  return <div className={'max-w-full overflow-x-auto rounded-xl border border-gray-200 bg-white ' + ministryFocus} role="region" aria-label="Ministry records" tabIndex={0}>
    <table className="w-full min-w-[32rem] text-left text-sm">
      <thead className="bg-slate-50 text-xs text-slate-600"><tr className="border-b border-gray-200">{columns.map(([label]) => <th scope="col" className="px-4 py-3" key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id} className="border-b border-gray-100">
        {columns.map(([label, render]) => <td key={label} className="px-4 py-3 align-middle">{render(row)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function MinistryManagement() {
  const { ministryId } = useParams();
  return ministryId ? <MinistryDetail key={ministryId} id={ministryId} /> : <MinistryDirectory />;
}

function MinistryDirectory() {
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [targetId, setTargetId] = useState('');
  const [view, setView] = useState(() => localStorage.getItem('heroes-ministry-view') === 'list' ? 'list' : 'grid');
  const { currentUser } = useOutletContext();
  function changeView(mode) {
    localStorage.setItem('heroes-ministry-view', mode);
    setView(mode);
  }

  return <section className={section}>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-medium text-slate-600">Community / Ministries</p>
        <h1 className="mt-2 text-[1.875rem] font-semibold leading-tight tracking-tight text-slate-900">Ministries</h1>
        <p className="mt-2 text-sm text-slate-600">Manage ministry teams, participants, and opportunities to serve.</p>
      </div>
      {currentUser.modules.ministry_create === true && <button type="button"
        className={'inline-flex items-center gap-2 rounded-lg bg-heroes-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 ' + ministryFocus}
        onClick={() => setAction({ title: 'New Ministry', path: base, method: 'POST', fields: ministryFields() })}>
        <Plus size={17} aria-hidden="true" /> New Ministry
      </button>}
    </div>
    {notice && <p role="status" className="rounded-lg bg-heroes-light px-4 py-3 text-sm text-heroes-dark">{notice}</p>}
    {currentUser.modules.ministry_detail !== false && <Collection header={response => response?.summary &&
      <MinistryMetrics total={response.summary.total} active={response.summary.active} />}
      path={base} refresh={revision} label="Search ministries" filters={['active', 'inactive']}
      grid={view === 'grid'} empty="No ministries yet" toolbar={<ViewToggle view={view} onChange={changeView} />}>
      {(rows) => view === 'grid' ? <MinistryGrid rows={rows} directory={directory} /> :
        <RecordsTable rows={rows} columns={[
          ['Ministry', (row) => <div className="max-w-sm"><MinistryIdentity record={row} href={directory + '/' + row.id} small /></div>],
          ['Status', (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />],
          ['Active participants', (row) => row.active_participant_count],
          ['Actions', (row) => <Link className={'font-semibold text-heroes-green hover:underline ' + ministryFocus}
            to={directory + '/' + row.id} aria-label={'View details for ' + row.name}>View Details</Link>],
        ]} />}
    </Collection>}
    {currentUser.modules.ministry_detail === false && currentUser.modules.ministry_operations === true &&
      <div className={panel}>
        <label className="block text-sm font-medium">Ministry ID
          <input className={ministryControl + ' ml-2'} inputMode="numeric" value={targetId}
            onChange={event => setTargetId(event.target.value)} />
        </label>
        <p className="text-sm text-slate-600">Enter the ID of the ministry you have been authorized to work with.</p>
        {currentUser.ministryEntryActions['ministries.members.assign'] && <EnrollmentButton
          disabled={!/^[1-9][0-9]*$/.test(targetId)} onClick={() => setAction({
            title: 'Assign Participant', path: base + '/' + targetId + '/members', method: 'POST',
            picker: base + '/' + targetId + '/eligible-members', fields: [roleField(), dateField('joined_at', 'Joining date')],
          })}>Assign Participant</EnrollmentButton>}
        {currentUser.ministryEntryActions['ministries.interests.create'] && <EnrollmentButton
          disabled={!/^[1-9][0-9]*$/.test(targetId)} onClick={() => setAction({
            title: 'Record Interest', path: base + '/' + targetId + '/interests', method: 'POST',
            picker: base + '/' + targetId + '/eligible-members', fields: [dateField('expressed_at', 'Date expressed')],
          })}>Record Interest</EnrollmentButton>}
      </div>}
    {action && <ActionDialog action={action} onClose={() => setAction(null)} onSaved={() => {
      setNotice(action.title === 'New Ministry' ? 'Ministry created.' : 'Changes saved.');
      setAction(null); setRevision((value) => value + 1);
    }} />}
  </section>;
}

function MinistryDetail({ id }) {
  const path = base + '/' + id;
  const [revision, setRevision] = useState(0);
  const [tab, setTab] = useState('Overview');
  const [notice, setNotice] = useState('');
  const [action, setAction] = useState(null);
  const result = useEnrollmentRequest(path, revision);
  useEffect(() => {
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener('focus', refresh);
    window.addEventListener('heroes-access-changed', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('heroes-access-changed', refresh);
    };
  }, []);
  const ministry = result?.response?.data;
  const can = (name) => capability(result?.response?.capabilities, name);
  const tabs = ['Overview'];
  if (can('members.view') || (ministry?.is_active && can('members.assign'))) tabs.push('Participants');
  if (can('interests.view') || (ministry?.is_active && can('interests.create'))) tabs.push('Interests');
  if (['leaders.view', 'leaders.assign'].some(can)) tabs.push('Roles & Access');
  const activeTab = tabs.includes(tab) ? tab : 'Overview';
  const start = (title, suffix, method, options = {}) => setAction({ title, path: path + suffix, method, ...options });

  return <section className={section}>
    <Link to={directory} className={'inline-flex items-center gap-2 text-sm font-semibold text-heroes-green hover:underline ' + ministryFocus}>
      <ArrowLeft size={16} aria-hidden="true" /> Back to Ministries
    </Link>
    {!result && <CollectionState loading />}
    <RequestError error={result?.error} />
    {notice && <p role="status" className="rounded-lg bg-heroes-light px-4 py-3 text-sm text-heroes-dark">{notice}</p>}
    {ministry && <>
      <div className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-[1_1_19rem] items-start gap-3">
            <MinistryIcon />
            <div className="min-w-0">
              <h1 className="break-words text-[1.875rem] font-semibold leading-tight tracking-tight text-slate-900">{ministry.name}</h1>
              <p className="mt-2 line-clamp-2 break-words text-sm text-slate-600">{ministry.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ministry.is_active ? 'active' : 'inactive'} />
            {can('update') && <EnrollmentButton onClick={() => start('Edit Ministry', '', 'PATCH', { fields: ministryFields(ministry) })}>Edit Ministry</EnrollmentButton>}
            {can('deactivate') && <details className="relative">
              <summary className={ministryControl + ' flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden'}>
                Actions <ChevronDown size={15} aria-hidden="true" />
              </summary>
              <button type="button" className={ministryControl + ' absolute right-0 z-10 mt-1 whitespace-nowrap shadow-sm'}
                onClick={(event) => {
                  event.currentTarget.closest('details').open = false;
                  start(ministry.is_active ? 'Deactivate Ministry' : 'Activate Ministry', '/status', 'PATCH', {
                    body: { is_active: !ministry.is_active }, submit: 'Confirm Status Change',
                    message: ministry.is_active ? 'Deactivate this ministry and retain its records?' : 'Activate this ministry?',
                  });
                }}>{ministry.is_active ? 'Deactivate Ministry' : 'Activate Ministry'}</button>
            </details>}
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <UsersRound size={17} aria-hidden="true" className="text-heroes-green" />
          <strong className="text-slate-900">{ministry.active_participant_count}</strong> active participants
        </p>
      </div>
      <nav aria-label="Ministry sections" className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white p-2">
        {tabs.map((name) => <button key={name} type="button" aria-current={activeTab === name ? 'page' : undefined}
          className={'rounded-md px-3 py-2 text-sm font-semibold ' + ministryFocus + (activeTab === name ? ' bg-heroes-light text-heroes-green' : ' text-gray-600 hover:bg-gray-100')}
          onClick={() => setTab(name)}>{name}</button>)}
      </nav>
      {activeTab === 'Overview' && <section className={panel}>
        <h2 className="text-lg font-semibold text-slate-900">About this ministry</h2>
        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{ministry.description || 'No description recorded.'}</p>
      </section>}
      {activeTab === 'Participants' && <>
        {ministry.is_active && can('members.assign') && <EnrollmentButton primaryAction onClick={() => start('Assign Participant', '/members', 'POST', {
          picker: path + '/eligible-members', fields: [roleField(), dateField('joined_at', 'Joining date')],
        })}>Assign or Rejoin Participant</EnrollmentButton>}
        {can('members.view') && <Collection path={path + '/members'} refresh={revision} label="Search participants" filters={['active', 'ended']} empty="No participants yet">
          {(rows) => <RecordsTable rows={rows} columns={[
            ['Member', (row) => <div className="flex items-center gap-2">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-heroes-light text-xs font-semibold text-heroes-green">
                {displayName(row.member).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')}
              </span>
              <span className="font-medium">{displayName(row.member)}</span>
            </div>], ['Participation role', (row) => row.role || '—'],
            ['Joined', (row) => row.joined_at || '—'], ['Status', (row) => <div className="space-y-1">
              <StatusBadge status={row.left_at ? 'ended' : 'active'} />{row.left_at && <p className="text-xs text-slate-600">{row.left_at}</p>}
            </div>],
            ['Actions', (row) => !row.left_at && <div className="flex flex-wrap gap-2">
              {ministry.is_active && can('members.update') && <EnrollmentButton onClick={() => start('Edit Participation', '/members/' + row.id, 'PATCH', {
                fields: [roleField(row.role), ...(row.joined_at ? [dateField('joined_at', 'Joining date', row.joined_at)] : [
                  { name: 'joined_at', label: 'Joining date', type: 'date' },
                ])],
              })}>Edit</EnrollmentButton>}
              {can('members.remove') && <EnrollmentButton onClick={() => start('End Participation', '/members/' + row.id, 'DELETE', {
                submit: 'End Participation', message: 'End this assignment and retain participation history?',
              })}>End</EnrollmentButton>}
            </div>],
          ]} />}
        </Collection>}
      </>}
      {activeTab === 'Interests' && <>
        {ministry.is_active && can('interests.create') && <EnrollmentButton primaryAction onClick={() => start('Record Interest', '/interests', 'POST', {
          picker: path + '/eligible-members', fields: [dateField('expressed_at', 'Date expressed')],
        })}>Record Interest</EnrollmentButton>}
        {can('interests.view') && <Collection path={path + '/interests'} refresh={revision} label="Search interests" filters={statuses} empty="No ministry interests yet">
          {(rows) => <RecordsTable rows={rows} columns={[
            ['Member', (row) => displayName(row.member)], ['Date expressed', (row) => row.expressed_at], ['Status', (row) => <StatusBadge status={row.status} />],
            ['Actions', (row) => ministry.is_active && row.status === 'pending' && can('interests.update') && <EnrollmentButton onClick={() => start('Update Interest', '/interests/' + row.id, 'PATCH', {
              fields: [{ name: 'status', label: 'Status', required: true, options: statuses.filter(status => status !== 'pending') }],
            })}>Update Status</EnrollmentButton>],
          ]} />}
        </Collection>}
      </>}
      {activeTab === 'Roles & Access' && <>
        <p className="text-sm text-slate-600">Application roles control access to this ministry. Participant assignments are managed in Participants.</p>
        {ministry.is_active && can('leaders.assign') && <EnrollmentButton primaryAction onClick={() => start('Assign Ministry Role', '/role-assignments', 'POST', {
          picker: path + '/role-assignments/options', roles: true,
        })}>Assign Ministry Role</EnrollmentButton>}
        {can('leaders.view') && <Collection path={path + '/role-assignments'} refresh={revision} empty="No ministry role assignments yet">
          {(rows) => <RecordsTable rows={rows} columns={[
            ['Account', (row) => row.user_name || '#' + row.user_id], ['Custom role', (row) => row.role_name || '#' + row.role_id],
            ['Ministry scope', () => ministry.name],
            ['Actions', (row) => row.can_revoke && <EnrollmentButton onClick={() => start('Revoke Ministry Role', '/role-assignments/' + row.id, 'DELETE', {
              submit: 'Revoke Ministry Role', message: 'Revoke this application role for this ministry?',
            })}>Revoke</EnrollmentButton>],
          ]} />}
        </Collection>}
      </>}
    </>}
    {action && <ActionDialog action={action} onClose={() => setAction(null)} onSaved={() => {
      setAction(null); setNotice('Changes saved.'); setRevision((value) => value + 1);
    }} />}
  </section>;
}
