import { apiRequest } from './api.js';

export const enrollmentPermissions = {
  visitors: 'visitors.view',
  contact: 'visitors.view-contact',
  classify: 'visitors.classify',
  create: 'membership-enrollments.create',
  view: 'membership-enrollments.view',
  verify: 'membership-enrollments.verify',
  progress: 'membership-enrollments.manage-progress',
  refer: 'membership-enrollments.refer',
  review: 'membership-enrollments.review',
  decide: 'membership-enrollments.decide',
  visitorCreate: 'visitors.create',
  visitorUpdate: 'visitors.update',
  visitorArchive: 'visitors.archive',
  visitorRestore: 'visitors.restore',
  provisionAccount: 'visitors.provision-account',
  linkAccount: 'visitors.link-account',
  linkHistory: 'visitors.view-link-history',
  assign: 'membership-enrollments.assign',
  configure: 'membership-workflow.configure',
  activate: 'membership-workflow.activate',
};

export const memberManagementPermissions = [
  'members.view', 'members.create', enrollmentPermissions.visitors,
  enrollmentPermissions.view, enrollmentPermissions.review,
  enrollmentPermissions.configure, enrollmentPermissions.activate,
];

const visitors = '/api/v1/visitors';
const enrollments = '/api/v1/membership-enrollments';
const revisions = '/api/v1/membership-process/revisions';

export function visitorListPath({ q, classification, enrollment, page, archived }) {
  const query = new URLSearchParams({ page });
  if (q) query.set('q', q);
  if (classification) query.set('classification', classification);
  if (enrollment !== 'any') query.set('enrollment', enrollment);
  if (archived) query.set('archived', '1');
  return visitors + '?' + query;
}

export function visitorPath(id) {
  return visitors + '/' + id;
}

export function enrollmentPath(id) {
  return enrollments + '/' + id;
}

export function boardPath({ page, stageId, review }) {
  const query = new URLSearchParams({ page });
  if (!review && stageId) query.set('stage_id', stageId);
  return (review ? enrollments + '/review-queue' : '/api/v1/membership-process/board') + '?' + query;
}

export function updateVisitorClassification(id, body) {
  return apiRequest(visitorPath(id) + '/classification', { method: 'PATCH', body });
}

export function recordVisitorWillingness(id, body) {
  return apiRequest(visitorPath(id) + '/willingness', { method: 'POST', body });
}

export function enrollVisitor(id, body) {
  return apiRequest(visitorPath(id) + '/enrollments', { method: 'POST', body });
}

export function updateEnrollment(id, action, body) {
  return apiRequest(enrollmentPath(id) + '/' + action, { method: 'POST', body });
}

export function findVisitorDuplicates(values) {
  return apiRequest(visitors + '/duplicate-candidates?' + new URLSearchParams(values));
}

export function registerVisitor(body, key) {
  return apiRequest(visitors, { method: 'POST', headers: { 'Idempotency-Key': key }, body });
}

export function updateVisitor(id, body) {
  return apiRequest(visitorPath(id), { method: 'PATCH', body });
}

export function changeVisitorArchive(id, action, body) {
  return apiRequest(visitorPath(id) + '/' + action, { method: 'PATCH', body });
}

export function assignEnrollment(id, body) {
  return apiRequest(enrollmentPath(id) + '/assignment', { method: 'PATCH', body });
}

export function decideEnrollment(id, body) {
  return apiRequest(enrollmentPath(id) + '/decision', { method: 'POST', body });
}

export function expressMembershipInterest(body) {
  return apiRequest('/api/v1/my-membership/willingness', { method: 'POST', body });
}

export function revisionPath(id) {
  return id == null ? revisions : revisions + '/' + id;
}

export function saveWorkflowRevision(id, body) {
  return apiRequest(revisionPath(id), { method: id == null ? 'POST' : 'PATCH', body });
}

export function validateWorkflowRevision(id) {
  return apiRequest(revisionPath(id) + '/validate', { method: 'POST' });
}
