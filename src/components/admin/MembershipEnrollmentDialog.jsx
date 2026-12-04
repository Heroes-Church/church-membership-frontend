import { useState } from 'react';
import { assignEnrollment, enrollmentPath, enrollmentPermissions as access, updateEnrollment } from '../../services/membershipEnrollmentApi';
import { statusLabel } from './followUpDisplay';
import { enrollmentDate, useEnrollmentRequest } from './useEnrollmentRequest';
import {
  EnrollmentButton, EnrollmentDialog, EnrollmentForm, EnrollmentPagination, RequestError,
} from './EnrollmentControls';

const transitionLabels = {
  advance: 'Advance Stage',
  pause: 'Pause Enrollment',
  resume: 'Resume Enrollment',
  withdraw: 'Withdraw Enrollment',
  refer: 'Refer for Review',
};

function EnrollmentHistory({ id, revision, stages, requirements }) {
  const [page, setPage] = useState(1);
  const result = useEnrollmentRequest(enrollmentPath(id) + '/history?page=' + page, revision);
  const response = result?.response;
  const stageName = (stageId) => stages.find((stage) => stage.id === stageId)?.label || 'Stage #' + stageId;
  return <section className="mt-5">
    <h3 className="font-semibold">Progress history</h3>
    {!result && <p role="status" className="text-sm">Loading history…</p>}
    <RequestError error={result?.error} />
    {response?.data.length === 0 && <p className="text-sm">No progress recorded.</p>}
    {response?.data.length > 0 && <ul className="mt-2 space-y-2 text-sm">
      {response.data.map((event) => {
        const before = event.changes?.before;
        const after = event.changes?.after;
        const previousStage = before?.current_stage_id;
        const nextStage = after?.current_stage_id ?? after?.stage_id;
        const requirement = requirements.find((item) => item.id === after?.requirement_id);
        return <li className="rounded-md border border-gray-200 p-2" key={event.id}>
          <p className="font-medium">{statusLabel(event.event)}</p>
          <p className="text-gray-600">{enrollmentDate(event.occurred_at, true)} Manila · Staff user #{event.actor_id}</p>
          {nextStage && nextStage !== previousStage && <p>
            {previousStage ? stageName(previousStage) + ' → ' : ''}{stageName(nextStage)}
          </p>}
          {event.event === 'requirement_verified' && after?.requirement_id && <p>
            {requirement?.label || 'Requirement #' + after.requirement_id} · {statusLabel(after.result)}
          </p>}
          {after?.status && <p>{statusLabel(after.status)}</p>}
          {event.event === 'assignment_changed' && <p>
            {before?.assigned_to ? 'Staff user #' + before.assigned_to : 'Unassigned'} → {after?.assigned_to ? 'Staff user #' + after.assigned_to : 'Unassigned'}
          </p>}
          {event.note && <p className="whitespace-pre-wrap break-words">{event.note}</p>}
        </li>;
      })}
    </ul>}
    <EnrollmentPagination meta={response?.meta} page={page} onPage={setPage} />
  </section>;
}

export default function MembershipEnrollmentDialog({ id, permissions, onUpdate, onClose }) {
  const [revision, setRevision] = useState(0);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState('');
  const canView = permissions.includes(access.view);
  const canRead = canView || permissions.includes(access.review);
  const result = useEnrollmentRequest(canRead ? enrollmentPath(id) : null, revision);
  const record = result?.response?.data;
  const actions = record?.available_actions;
  const canAssign = canView && permissions.includes(access.assign) && actions?.assign;
  const stage = record?.stages.find((item) => item.id === record.current_stage_id);
  const transitions = Object.entries(transitionLabels).filter(([action]) =>
    actions?.[action] && permissions.includes(action === 'refer' ? access.refer : access.progress)
  );
  const nextIds = actions?.advance?.next_stage_ids ?? (actions?.advance ? [actions.advance.next_stage_id] : []);
  const nextStages = (record?.stages ?? []).filter((item) => nextIds.includes(item.id));

  function updated() {
    setForm(null);
    setNotice('Enrollment updated.');
    setRevision((value) => value + 1);
    onUpdate();
  }

  return <EnrollmentDialog title={record?.visitor.name || 'Membership Enrollment'} onClose={onClose}>
    <RequestError error={result?.error} />
    {!canRead && <p className="text-sm">Your account does not have permission to view this enrollment.</p>}
    {!result && canRead && <p role="status" className="text-sm">Loading enrollment…</p>}
    {notice && <p role="status" className="mb-3 text-sm text-emerald-800">{notice}</p>}
    {record && <>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Enrollment</dt><dd>#{record.id} · {statusLabel(record.status)}</dd></div>
        <div><dt className="font-semibold">Visitor</dt><dd>{record.visitor.name} · #{record.visitor.id}</dd></div>
        <div><dt className="font-semibold">Enrolled</dt><dd>{enrollmentDate(record.enrolled_at) || 'Not recorded'}</dd></div>
        <div><dt className="font-semibold">Current stage</dt><dd>{stage?.label || 'Unavailable'}</dd></div>
        <div><dt className="font-semibold">Enrolled by</dt><dd>Staff user #{record.enrolled_by}</dd></div>
        <div><dt className="font-semibold">Assigned to</dt><dd>{record.assigned_to ? 'Staff user #' + record.assigned_to : 'Unassigned'}</dd></div>
      </dl>
      <section className="mt-5">
        <h3 className="font-semibold">Stage requirements</h3>
        {record.requirements.length === 0 && <p className="text-sm">No requirements are defined for this stage.</p>}
        <ul className="mt-2 space-y-2">
          {record.requirements.map((item) => <li key={item.id} className="rounded-md border border-gray-200 p-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{item.label} {item.required ? '(required)' : '(optional)'}</p>
                <p>{statusLabel(item.verification?.result) || 'Not verified'}</p>
                {item.verification && <p className="text-gray-600">
                  {enrollmentDate(item.verification.verified_at, true)} Manila · Staff user #{item.verification.verified_by}
                </p>}
              </div>
              {actions?.verify && permissions.includes(access.verify) && !form && <EnrollmentButton
                onClick={() => setForm({ type: 'verify', item })}>Verify Requirement</EnrollmentButton>}
            </div>
          </li>)}
        </ul>
      </section>
      {!form && (canAssign || transitions.length > 0) && <div className="mt-4 flex flex-wrap gap-2">
        {canAssign && <EnrollmentButton onClick={() => setForm({ type: 'assign' })}>Assign/Reassign Staff</EnrollmentButton>}
        {transitions.map(([action, label]) => <EnrollmentButton key={action} onClick={() => setForm({ type: action })}>{label}</EnrollmentButton>)}
      </div>}
      {form?.type === 'assign' && canAssign && <EnrollmentForm label="Save Assignment" fields={[
        { name: 'assigned_to', label: 'Staff user ID (leave blank to unassign)', type: 'number', initial: record.assigned_to ?? '' },
        { name: 'reason', label: 'Assignment reason', type: 'textarea', required: true },
      ]} save={({ assigned_to, reason }) => assignEnrollment(id, {
        assigned_to: assigned_to ? Number(assigned_to) : null, reason,
      })} onSaved={updated} onCancel={() => setForm(null)}>
        <p className="text-sm">Enter the ID of active, verified staff authorized to manage enrollments in this church.</p>
      </EnrollmentForm>}
      {form?.type === 'verify' && actions?.verify && permissions.includes(access.verify) && <EnrollmentForm
        label="Save Verification" fields={[
          { name: 'result', label: 'Verification result', options: ['verified', 'not_met', ...(form.item.allows_exception ? ['exception'] : [])], required: true },
          { name: 'note', label: 'Note (required for an exception)', type: 'textarea' },
        ]} save={(values) => updateEnrollment(id, 'verifications', { requirement_id: form.item.id, ...values })}
        onSaved={updated} onCancel={() => setForm(null)}>
        <p className="text-sm">{form.item.label}</p>
      </EnrollmentForm>}
      {form && transitions.some(([action]) => action === form.type) && <EnrollmentForm
        label={transitionLabels[form.type]} fields={[...(form.type === 'advance' && nextStages.length > 1 ? [{
          name: 'next_stage_id', label: 'Next stage', required: true,
          options: nextStages.map((item) => ({ value: item.id, text: item.label })),
        }] : []), {
          name: 'reason', label: 'Administrative reason', type: 'textarea', required: ['withdraw', 'refer'].includes(form.type),
        }]} save={(values) => {
          const body = { expected_stage_id: record.current_stage_id, ...values };
          if (form.type === 'refer') return updateEnrollment(id, 'referral', body);
          return updateEnrollment(id, 'transitions', {
            ...body, action: form.type,
            ...(form.type === 'advance' ? { next_stage_id: Number(values.next_stage_id || actions.advance.next_stage_id) } : {}),
          });
        }} onSaved={updated} onCancel={() => setForm(null)}>
        {form.type === 'advance' && nextStages.length === 1 && <p className="text-sm">Next stage: {nextStages[0].label}</p>}
        {form.type === 'withdraw' && <p className="text-sm">This closes the enrollment and retains its history.</p>}
        {form.type === 'refer' && <p className="text-sm">Send this application to authorized church reviewers.</p>}
      </EnrollmentForm>}
      {canView && <EnrollmentHistory id={id} revision={revision} stages={record.stages} requirements={record.requirements} />}
    </>}
  </EnrollmentDialog>;
}
