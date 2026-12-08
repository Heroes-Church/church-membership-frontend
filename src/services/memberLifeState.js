const servingBadgeMap = {
  pending: { label: 'Pending', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'emerald' },
  declined: { label: 'Declined', tone: 'gray' },
  withdrawn: { label: 'Withdrawn', tone: 'gray' },
};

export function servingRequestBadge(status) {
  const key = typeof status === 'string' ? status.toLowerCase() : '';
  if (servingBadgeMap[key]) {
    return servingBadgeMap[key];
  }
  const fallbackLabel = key
    ? key.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Unknown';
  return { label: fallbackLabel, tone: 'gray' };
}

export function canRequestMinistry(ministryId, activeMinistries = [], requests = []) {
  const targetId = Number(ministryId);
  const isServing = (Array.isArray(activeMinistries) ? activeMinistries : []).some(
    (item) => Number(item?.ministry_id ?? item?.id) === targetId,
  );
  if (isServing) {
    return { allowed: false, reason: 'Already serving' };
  }

  const hasPending = (Array.isArray(requests) ? requests : []).some(
    (req) => Number(req?.ministry_id ?? req?.ministry?.id) === targetId && req?.status === 'pending',
  );
  if (hasPending) {
    return { allowed: false, reason: 'Request pending' };
  }

  return { allowed: true, reason: null };
}

export function lighthouseState(groups, gathering) {
  void gathering;
  return Array.isArray(groups) && groups.length > 0 ? 'assigned' : 'unassigned';
}
