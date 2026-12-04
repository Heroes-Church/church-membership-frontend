import { useRef, useState } from 'react';
import { enrollmentPermissions as access, revisionPath, saveWorkflowRevision, validateWorkflowRevision } from '../../services/membershipEnrollmentApi';
import { statusLabel } from './followUpDisplay';
import { enrollmentDate, useEnrollmentRequest } from './useEnrollmentRequest';
import { EnrollmentButton, EnrollmentDialog, EnrollmentPagination, RequestError } from './EnrollmentControls';

const input = 'mt-1 block w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-sm';
const codePattern = '[a-z][a-z0-9_\\-]*';
const ruleLabels = { allows_pause: 'Allow pause and resume', allows_withdrawal: 'Allow withdrawal' };
const newKey = () => crypto.randomUUID();

function fromRevision(revision) {
  return {
    label: revision?.label ?? '',
    rules: revision?.rules ?? { allows_pause: false, allows_withdrawal: false },
    stages: (revision?.stages ?? []).map((stage) => ({
      ...stage, key: newKey(), requirements: stage.requirements.map((item) => ({ ...item, key: newKey() })),
    })),
    transitions: (revision?.transitions ?? []).map((edge) => ({ ...edge, key: newKey() })),
  };
}

function TextField({ label, value, onChange, ...props }) {
  return <label className="text-sm">
    {label}<input className={input} value={value} onChange={(event) => onChange(event.target.value)} {...props} />
  </label>;
}

function Toggle({ label, value, onChange }) {
  return <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />{label}
  </label>;
}

function StageEditor({ stage, onChange, onRemove }) {
  const patch = (fields) => onChange({ ...stage, ...fields });
  const replaceRequirement = (key, fields) => patch({
    requirements: stage.requirements.map((item) => item.key === key ? { ...item, ...fields } : item),
  });

  return <fieldset className="space-y-3 rounded-md border border-gray-200 p-3">
    <legend className="px-1 text-sm font-semibold">{stage.label || 'New stage'}</legend>
    <div className="grid gap-2 sm:grid-cols-3">
      <TextField label="Stage name" value={stage.label} required maxLength={120} onChange={(label) => patch({ label })} />
      <TextField label="Stage code" value={stage.code} required pattern={codePattern} maxLength={64} onChange={(code) => patch({ code })} />
      <TextField label="Stage order" value={stage.position} type="number" required min={1} max={1000}
        onChange={(position) => patch({ position })} />
    </div>
    <Toggle label="Allow referral from this stage" value={stage.allows_referral} onChange={(allows_referral) => patch({ allows_referral })} />
    {stage.requirements.map((item) => <fieldset key={item.key} className="rounded border border-gray-200 p-2">
      <legend className="px-1 text-sm">{item.label || 'New requirement'}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <TextField label="Requirement name" value={item.label} required maxLength={120} onChange={(label) => replaceRequirement(item.key, { label })} />
        <TextField label="Requirement code" value={item.code} required pattern={codePattern} maxLength={64} onChange={(code) => replaceRequirement(item.key, { code })} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Toggle label="Required" value={item.required} onChange={(required) => replaceRequirement(item.key, { required })} />
        <Toggle label="Allow exception" value={item.allows_exception} onChange={(allows_exception) => replaceRequirement(item.key, { allows_exception })} />
        <EnrollmentButton onClick={() => patch({ requirements: stage.requirements.filter((entry) => entry.key !== item.key) })}>Remove Requirement</EnrollmentButton>
      </div>
    </fieldset>)}
    <div className="flex flex-wrap gap-2">
      <EnrollmentButton disabled={stage.requirements.length >= 30} onClick={() => patch({ requirements: [...stage.requirements, {
        key: newKey(), code: '', label: '', required: true, allows_exception: false,
      }] })}>Add Requirement</EnrollmentButton>
      <EnrollmentButton onClick={onRemove}>Remove Stage</EnrollmentButton>
    </div>
  </fieldset>;
}

function ValidationErrors({ error }) {
  return <>
    <RequestError error={error} />
    {error?.data?.errors && <ul className="my-2 list-disc space-y-1 pl-5 text-sm text-red-800">
      {Object.entries(error.data.errors).map(([field, messages]) => <li key={field}>{messages.join(' ')}</li>)}
    </ul>}
  </>;
}

function WorkflowDraftEditor({ revision, onSaved, onCancel }) {
  const [definition, setDefinition] = useState(() => fromRevision(revision));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pending = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const body = {
      label: definition.label,
      rules: definition.rules,
      stages: definition.stages.map(({ code, label, position, allows_referral, requirements }) => ({
        code, label, position: Number(position), allows_referral,
        requirements: requirements.map(({ code, label, required, allows_exception }) => ({ code, label, required, allows_exception })),
      })),
      transitions: definition.transitions.map(({ from, to }) => ({ from, to })),
      ...(revision ? { version: revision.version } : {}),
    };
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await saveWorkflowRevision(revision?.id, body);
      onSaved(result.data);
    } catch (failure) {
      setError(failure);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function updateStage(stage, next) {
    setDefinition((current) => ({
      ...current,
      stages: current.stages.flatMap((item) => item.key !== stage.key ? [item] : next ? [next] : []),
      transitions: current.transitions.flatMap((edge) => {
        if (!stage.code || next?.code === stage.code) return [edge];
        if (edge.from !== stage.code && edge.to !== stage.code) return [edge];
        return next?.code ? [{
          ...edge, from: edge.from === stage.code ? next.code : edge.from, to: edge.to === stage.code ? next.code : edge.to,
        }] : [];
      }),
    }));
  }

  return <form onSubmit={submit} className="space-y-3">
    <ValidationErrors error={error} />
    <fieldset disabled={busy} className="space-y-3">
      <TextField label="Revision name" value={definition.label} required maxLength={100}
        onChange={(label) => setDefinition((current) => ({ ...current, label }))} />
      <fieldset className="space-y-2 rounded-md border border-gray-200 p-3">
        <legend className="px-1 text-sm font-semibold">Rules</legend>
        {Object.entries(ruleLabels).map(([key, label]) => <Toggle key={key} label={label} value={definition.rules[key]}
          onChange={(value) => setDefinition((current) => ({ ...current, rules: { ...current.rules, [key]: value } }))} />)}
      </fieldset>
      {definition.stages.map((stage) => <StageEditor key={stage.key} stage={stage}
        onChange={(next) => updateStage(stage, next)} onRemove={() => updateStage(stage, null)} />)}
      <EnrollmentButton disabled={definition.stages.length >= 30} onClick={() => setDefinition((current) => ({
        ...current, stages: [...current.stages, {
          key: newKey(), code: '', label: '', position: Math.max(0, ...current.stages.map((stage) => Number(stage.position))) + 1,
          allows_referral: false, requirements: [],
        }],
      }))}>Add Stage</EnrollmentButton>
      <fieldset className="space-y-2 rounded-md border border-gray-200 p-3">
        <legend className="px-1 text-sm font-semibold">Allowed transitions</legend>
        {definition.transitions.map((edge) => <div className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]" key={edge.key}>
          {['from', 'to'].map((end) => <label key={end} className="text-sm">{end === 'from' ? 'From stage' : 'To stage'}
            <select className={input} required value={edge[end]} onChange={(event) => {
              const value = event.target.value;
              setDefinition((current) => ({
                ...current, transitions: current.transitions.map((item) => item.key === edge.key ? { ...item, [end]: value } : item),
              }));
            }}>
              <option value="">Select stage</option>
              {definition.stages.filter((stage) => stage.code).map((stage) => <option key={stage.key} value={stage.code}>{stage.label || stage.code}</option>)}
            </select>
          </label>)}
          <EnrollmentButton onClick={() => setDefinition((current) => ({
            ...current, transitions: current.transitions.filter((item) => item.key !== edge.key),
          }))}>Remove Transition</EnrollmentButton>
        </div>)}
        <EnrollmentButton disabled={definition.stages.filter((stage) => stage.code).length < 2 || definition.transitions.length >= 150}
          onClick={() => setDefinition((current) => ({ ...current, transitions: [...current.transitions, { key: newKey(), from: '', to: '' }] }))}>
          Add Transition
        </EnrollmentButton>
      </fieldset>
    </fieldset>
    <div className="flex gap-2">
      <EnrollmentButton primaryAction type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save Draft'}</EnrollmentButton>
      <EnrollmentButton onClick={onCancel} disabled={busy}>Cancel</EnrollmentButton>
    </div>
  </form>;
}

function WorkflowDefinition({ record }) {
  return <div className="space-y-3 text-sm">
    <p>{record.rules.allows_pause ? 'Pause and resume allowed' : 'Pause and resume disabled'} · {record.rules.allows_withdrawal ? 'Withdrawal allowed' : 'Withdrawal disabled'}</p>
    <h3 className="font-semibold">Stages and requirements</h3>
    {record.stages.length === 0 && <p>No stages defined.</p>}
    <ol className="space-y-2">
      {record.stages.map((stage) => <li className="rounded border border-gray-200 p-2" key={stage.id}>
        <p className="font-semibold">{stage.position}. {stage.label} <span className="font-normal text-gray-600">({stage.code})</span></p>
        {stage.allows_referral && <p>Referral allowed</p>}
        {stage.requirements.map((item) => <p key={item.id}>{item.label} · {item.required ? 'Required' : 'Optional'}{item.allows_exception && ' · Exception allowed'}</p>)}
      </li>)}
    </ol>
    <h3 className="font-semibold">Allowed transitions</h3>
    {record.transitions.length === 0 && <p>No transitions defined.</p>}
    {record.transitions.map((edge) => <p key={edge.from + ':' + edge.to}>{edge.from} → {edge.to}</p>)}
  </div>;
}

function RevisionHistory({ id }) {
  const [page, setPage] = useState(1);
  const result = useEnrollmentRequest(revisionPath(id) + '/history?page=' + page);
  const response = result?.response;
  return <section className="mt-4 space-y-2 text-sm">
    <h3 className="font-semibold">Revision history</h3>
    {!result && <p role="status">Loading history…</p>}
    <RequestError error={result?.error} />
    {response?.data.length === 0 && <p>No history yet.</p>}
    {response?.data.map((event) => <details key={event.id} className="rounded-md border border-gray-200 p-2">
      <summary className="cursor-pointer">{statusLabel(event.event)} · {enrollmentDate(event.occurred_at, true)} Manila · Staff #{event.actor_id}</summary>
      <pre className="mt-2 whitespace-pre-wrap break-words text-xs">{JSON.stringify(event.details, null, 2)}</pre>
    </details>)}
    <EnrollmentPagination meta={response?.meta} page={page} onPage={setPage} />
  </section>;
}

function WorkflowRevisionDialog({ id, canConfigure, canActivate, revision, onClose, onChanged }) {
  const [editing, setEditing] = useState(id === null);
  const [showHistory, setShowHistory] = useState(false);
  const [valid, setValid] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState(null);
  const result = useEnrollmentRequest(id === null ? null : revisionPath(id), revision);
  const record = result?.response?.data;
  const draft = record && !record.approved_at && !record.active;

  async function validate() {
    setValidating(true);
    setError(null);
    setValid(false);
    try {
      const response = await validateWorkflowRevision(id);
      setValid(response.data.valid === true ? response.data.version : false);
    } catch (failure) {
      setError(failure);
    } finally {
      setValidating(false);
    }
  }

  return <EnrollmentDialog title={id === null ? 'Create Draft' : record?.label ?? 'Workflow Revision'} onClose={onClose}>
    <RequestError error={result?.error} />
    {id !== null && !result && <p role="status">Loading revision…</p>}
    {editing && canConfigure && (id === null || draft) ? <WorkflowDraftEditor revision={record}
      onSaved={(saved) => { setEditing(false); setValid(false); setError(null); onChanged(saved.id); }}
      onCancel={id === null ? onClose : () => setEditing(false)} /> : record && <>
      <p className="mb-3 text-sm font-medium">{record.active ? 'Active' : draft ? 'Draft' : 'Published'} · Version {record.version}</p>
      {record.approval_reference && <p className="mb-3 text-sm break-words">Approval reference: {record.approval_reference}</p>}
      <WorkflowDefinition record={record} />
      <div className="mt-4 flex flex-wrap gap-2">
        {draft && canConfigure && <EnrollmentButton onClick={() => setEditing(true)}>Edit Draft</EnrollmentButton>}
        {draft && <EnrollmentButton onClick={validate} disabled={validating}>{validating ? 'Validating…' : 'Validate Draft'}</EnrollmentButton>}
        <EnrollmentButton aria-expanded={showHistory} onClick={() => setShowHistory(!showHistory)}>Revision History</EnrollmentButton>
        {draft && canActivate && <EnrollmentButton disabled>Activate Workflow</EnrollmentButton>}
      </div>
      {draft && canActivate && <p className="mt-2 text-sm text-gray-600">Activation is disabled pending Heroes Church approval.</p>}
      {valid !== false && <p className={`mt-2 text-sm ${valid === record.version ? 'text-emerald-800' : 'text-amber-800'}`} role="status">
        {valid === record.version ? `Draft version ${valid} passed Laravel validation.` :
          `Version ${valid} was validated. Reopen this revision to see its latest changes.`}
      </p>}
      <ValidationErrors error={error} />
      {showHistory && <RevisionHistory key={revision} id={record.id} />}
    </>}
  </EnrollmentDialog>;
}

export default function WorkflowConfigurationPanel({ permissions }) {
  const canConfigure = permissions.includes(access.configure);
  const canActivate = permissions.includes(access.activate);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(undefined);
  const result = useEnrollmentRequest(canConfigure || canActivate ? revisionPath() + '?page=' + page : null, revision);
  const response = result?.response;

  if (!canConfigure && !canActivate) return null;

  return <section className="mt-4 rounded-lg border border-gray-200 bg-white p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Workflow Configuration</h2>
      {canConfigure && <EnrollmentButton primaryAction onClick={() => setSelected(null)}>Create Draft</EnrollmentButton>}
    </header>
    {!result && <p role="status" className="mt-3 text-sm">Loading revisions…</p>}
    <RequestError error={result?.error} />
    {response?.data.length === 0 && <p className="mt-3 text-sm text-gray-600">No workflow revisions yet.</p>}
    <ul className="mt-3 space-y-2">
      {response?.data.map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 p-3 text-sm">
        <div><p className="font-semibold">{record.label}</p>
          <p>{record.active ? 'Active' : record.approved_at ? 'Published' : 'Draft'} · Version {record.version}</p></div>
        <EnrollmentButton onClick={() => setSelected(record.id)}>View Revision</EnrollmentButton>
      </li>)}
    </ul>
    <EnrollmentPagination meta={response?.meta} page={page} onPage={setPage} />
    {selected !== undefined && <WorkflowRevisionDialog key={selected ?? 'new'} id={selected} revision={revision}
      canConfigure={canConfigure} canActivate={canActivate} onClose={() => setSelected(undefined)}
      onChanged={(id) => { setSelected(id); setRevision((value) => value + 1); }} />}
  </section>;
}
