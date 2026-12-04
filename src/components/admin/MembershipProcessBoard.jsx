import { useState } from 'react';
import { boardPath, enrollmentPermissions as access } from '../../services/membershipEnrollmentApi';
import { statusLabel } from './followUpDisplay';
import { enrollmentDate, useEnrollmentRequest } from './useEnrollmentRequest';
import { EnrollmentButton, EnrollmentPagination, RequestError } from './EnrollmentControls';

const stageColors = ['bg-indigo-600', 'bg-orange-500', 'bg-fuchsia-600', 'bg-red-600', 'bg-cyan-600', 'bg-emerald-600'];
const prototypeStages = [
  'Visitor / Newcomer', 'Membership Class', 'Individual Dialogue', 'Commitment Card',
  'Baptism Verification', 'Authorized Review',
];

function PrototypeBoard() {
  return <>
    <p className="mb-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900" role="status">
      Membership enrollment is awaiting Heroes Church approval. The stages shown are a prototype and enrollment actions are disabled.
    </p>
    <div className="overflow-x-auto pb-2" role="region" tabIndex={0} aria-label="Prototype membership stages">
      <div className="grid min-w-[900px] grid-cols-6 gap-2">
        {prototypeStages.map((label, index) => <section key={label} aria-labelledby={'prototype-stage-' + index}>
          <header className="mb-2 flex flex-wrap items-center gap-1.5 px-1">
            <span aria-hidden="true" className={'h-2 w-2 shrink-0 rounded-full ' + stageColors[index]} />
            <h3 id={'prototype-stage-' + index} className="text-xs font-semibold">{label}</h3>
            <span className="rounded bg-amber-50 px-1 text-xs text-amber-800">Prototype</span>
          </header>
          <div className="min-h-80 rounded-md bg-slate-50 p-1.5">
            <p className="p-2 text-xs text-gray-600">No enrolled applicants.</p>
          </div>
        </section>)}
      </div>
    </div>
  </>;
}

export default function MembershipProcessBoard({ permissions, revision, onUpdate, onViewEnrollment }) {
  const canView = permissions.includes(access.view);
  const canReview = permissions.includes(access.review);
  const [queue, setQueue] = useState(false);
  const [stageId, setStageId] = useState('');
  const [page, setPage] = useState(1);
  const review = canReview && (queue || !canView);
  const path = canView || canReview ? boardPath({ page, stageId, review }) : null;
  const result = useEnrollmentRequest(path, revision);
  const response = result?.response;
  const stages = response?.stages || [];
  const visibleStages = stageId ? stages.filter((stage) => String(stage.id) === stageId) : stages;

  return <section className="rounded-lg bg-white p-4 sm:p-6">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Membership Process Board</h2>
      {path && <EnrollmentButton onClick={onUpdate}>Refresh</EnrollmentButton>}
    </header>
    {canView && canReview && <label className="mb-3 block text-sm">View
      <select className="ml-2 rounded-md border border-gray-300 p-2" value={review ? 'queue' : 'board'}
        onChange={(event) => { setQueue(event.target.value === 'queue'); setStageId(''); setPage(1); }}>
        <option value="board">Enrollment board</option><option value="queue">Review queue</option>
      </select>
    </label>}
    {!path && <p className="text-sm">Viewing the board or review queue requires an enrollment permission.</p>}
    {path && !result && <p role="status" className="text-sm">Loading membership process…</p>}
    <RequestError error={result?.error} />
    {response && !review && !response.active_revision_id && <PrototypeBoard />}
    {response?.active_revision_id && !review && <>
      {stages.length > 0 && <>
        <label className="mb-3 block text-sm">Stage
          <select className="ml-2 rounded-md border border-gray-300 p-2" value={stageId}
            onChange={(event) => { setStageId(event.target.value); setPage(1); }}>
            <option value="">All stages</option>
            {stages.map((stage) => <option value={stage.id} key={stage.id}>{stage.label} ({stage.enrollment_count})</option>)}
          </select>
        </label>
        <div className="overflow-x-auto pb-2" role="region" tabIndex={0} aria-label="Membership stages">
          <div className="grid gap-2" style={{
            minWidth: visibleStages.length * 150, gridTemplateColumns: 'repeat(' + visibleStages.length + ', minmax(0, 1fr))',
          }}>
            {visibleStages.map((stage) => {
              const applicants = response.data.filter((item) => item.current_stage_id === stage.id);
              const color = stageColors[stages.indexOf(stage) % stageColors.length];
              return <section key={stage.id} aria-labelledby={'membership-stage-' + stage.id}>
                <header className="mb-2 flex items-center gap-1.5 px-1">
                  <span aria-hidden="true" className={'h-2 w-2 shrink-0 rounded-full ' + color} />
                  <h3 id={'membership-stage-' + stage.id} className="text-xs font-semibold">{stage.label}</h3>
                  <span className="rounded bg-emerald-50 px-1 text-xs text-emerald-800">{stage.enrollment_count}</span>
                </header>
                <div className="min-h-80 space-y-2 rounded-md bg-slate-50 p-1.5">
                  {applicants.length === 0 && <p className="p-2 text-xs text-gray-600">
                    {stage.enrollment_count ? 'No applicants on this page.' : 'No enrolled applicants.'}
                  </p>}
                  {applicants.map((item) => <button type="button" key={item.id} onClick={() => onViewEnrollment(item.id)}
                    className="block w-full rounded-md border border-gray-200 bg-white p-2 text-left text-xs shadow-sm hover:border-emerald-500">
                    <span className="block break-words font-semibold">{item.visitor.name}</span>
                    <span className="block text-gray-600">#{item.id} · {statusLabel(item.status)}</span>
                  </button>)}
                </div>
              </section>;
            })}
          </div>
        </div>
      </>}
      {response.active_revision_id && stages.length === 0 && <p className="text-sm">No stages are available for this workflow.</p>}
    </>}
    {response && review && <>
      <h3 className="mb-2 font-semibold">Review queue</h3>
      {response.data.length === 0 && <p className="text-sm">No enrollments are awaiting review.</p>}
      <ul className="space-y-2 text-sm">
        {response.data.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 p-2">
          <span>Enrollment #{item.id} · Referred {enrollmentDate(item.referred_at) || 'date not recorded'}</span>
          <EnrollmentButton onClick={() => onViewEnrollment(item.id)}>View Enrollment</EnrollmentButton>
        </li>)}
      </ul>
    </>}
    {(review || response?.active_revision_id) && <EnrollmentPagination meta={response?.meta} page={page} onPage={setPage} />}
  </section>;
}
