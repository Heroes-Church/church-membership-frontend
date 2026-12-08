export const inboxCategories = [
  'follow_up',
  'serving_request',
  'enrollment',
  'account_link',
  'lighthouse',
  'announcement',
  'profile',
];

const CATEGORY_META = {
  follow_up: { label: 'Follow-ups', tone: 'amber' },
  serving_request: { label: 'Serving Requests', tone: 'blue' },
  enrollment: { label: 'Enrollments', tone: 'blue' },
  account_link: { label: 'Account Links', tone: 'amber' },
  lighthouse: { label: 'Lighthouse', tone: 'emerald' },
  announcement: { label: 'Announcements', tone: 'emerald' },
  profile: { label: 'Profile', tone: 'gray' },
};

export function categoryMeta(category) {
  return CATEGORY_META[category] ?? { label: 'General', tone: 'gray' };
}

function parseTimestamp(value) {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

export function isActionNeeded(item) {
  return Boolean(item?.requires_action) && !item?.resolved_at;
}

export function inboxCounts(items) {
  const list = Array.isArray(items) ? items : [];
  let unread = 0;
  let actionNeeded = 0;
  let assignedToMe = 0;

  for (const item of list) {
    if (!item?.read_at) unread += 1;
    if (isActionNeeded(item)) actionNeeded += 1;
    if (item?.assigned_to_me === true && !item?.resolved_at) assignedToMe += 1;
  }

  return {
    total: list.length,
    unread,
    actionNeeded,
    assignedToMe,
  };
}

export function filterInboxItems(items, { tab = 'all', category = 'all', isAdmin = false } = {}) {
  const list = Array.isArray(items) ? items : [];

  const filtered = list.filter((item) => {
    if (!item) return false;

    if (tab === 'unread' && item.read_at) return false;
    if (tab === 'action' && !isActionNeeded(item)) return false;
    if (tab === 'assigned') {
      if (!isAdmin) return false;
      if (!(item.assigned_to_me === true && !item.resolved_at)) return false;
    }

    if (category && category !== 'all' && item.category !== category) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    const aAction = isActionNeeded(a) ? 1 : 0;
    const bAction = isActionNeeded(b) ? 1 : 0;
    if (tab === 'all' && aAction !== bAction) {
      return bAction - aAction;
    }
    return parseTimestamp(b.created_at) - parseTimestamp(a.created_at);
  });
}

export function buildFallbackInboxItems(dashboardData, isAdmin = false) {
  if (!dashboardData || typeof dashboardData !== 'object') return [];

  const nowIso = new Date().toISOString();
  const items = [];

  if (isAdmin) {
    const followItems = Array.isArray(dashboardData.follow?.items) ? dashboardData.follow.items : [];
    for (const f of followItems) {
      const id = f?.id ?? f?.member_id ?? f?.name ?? items.length;
      const memberName = f?.name || f?.member_name || 'A church member';
      items.push({
        id: `follow-up-${id}`,
        category: 'follow_up',
        title: `Follow-up due: ${memberName}`,
        body: f?.summary || f?.reason || `${memberName} needs pastoral check-in and follow-up contact.`,
        action_url: '/admin/members',
        action_label: 'Open Member Directory',
        requires_action: true,
        assigned_to_me: Boolean(f?.assigned_to_me ?? f?.is_assigned_to_me ?? false),
        created_at: f?.due_at || f?.updated_at || f?.created_at || nowIso,
        read_at: null,
        resolved_at: null,
      });
    }

    const accountsCount = Number(dashboardData.accounts ?? 0);
    if (accountsCount > 0) {
      items.push({
        id: 'admin-account-links',
        category: 'account_link',
        title: `${accountsCount} ${accountsCount === 1 ? 'guest account' : 'guest accounts'} awaiting action`,
        body: 'Pending visitor account activations or link approvals need staff review in Member Management.',
        action_url: '/admin/members',
        action_label: 'Review Guest Accounts',
        requires_action: true,
        assigned_to_me: false,
        created_at: nowIso,
        read_at: null,
        resolved_at: null,
      });
    }

    const reviewsCount = Number(dashboardData.reviews ?? 0);
    if (reviewsCount > 0) {
      items.push({
        id: 'admin-membership-reviews',
        category: 'enrollment',
        title: `${reviewsCount} membership ${reviewsCount === 1 ? 'review' : 'reviews'} pending`,
        body: 'Applicants have been referred for final membership review and decision.',
        action_url: '/admin/members',
        action_label: 'Open Review Queue',
        requires_action: true,
        assigned_to_me: false,
        created_at: nowIso,
        read_at: null,
        resolved_at: null,
      });
    }

    const tasks = Array.isArray(dashboardData.tasks) ? dashboardData.tasks : [];
    for (const [index, task] of tasks.entries()) {
      const id = task?.id ?? index;
      items.push({
        id: `admin-task-${id}`,
        category: task?.category && CATEGORY_META[task.category] ? task.category : 'follow_up',
        title: task?.title || 'Assigned staff task',
        body: task?.description || task?.body || 'You have an assigned pastoral or administrative task.',
        action_url: task?.action_url || '/admin/members',
        action_label: task?.action_label || 'View Task',
        requires_action: true,
        assigned_to_me: true,
        created_at: task?.due_at || task?.created_at || nowIso,
        read_at: null,
        resolved_at: null,
      });
    }

    return items;
  }

  // Member / Guest fallback synthesis
  const links = Array.isArray(dashboardData.links) ? dashboardData.links : [];
  for (const [index, link] of links.entries()) {
    const id = link?.id ?? index;
    items.push({
      id: `member-link-${id}`,
      category: 'account_link',
      title: link?.title || 'Account link request needs your confirmation',
      body: link?.message || 'Church staff requested to link your visitor profile to your account. Please confirm or decline.',
      action_url: '/account/link-requests',
      action_label: 'Confirm Link',
      requires_action: true,
      assigned_to_me: false,
      created_at: link?.created_at || nowIso,
      read_at: null,
      resolved_at: null,
    });
  }

  if (dashboardData.gathering && typeof dashboardData.gathering === 'object') {
    const g = dashboardData.gathering;
    items.push({
      id: `member-gathering-${g.id ?? 'upcoming'}`,
      category: 'lighthouse',
      title: g.title ? `Upcoming gathering: ${g.title}` : 'Upcoming Lighthouse gathering',
      body: 'Confirm your attendance and view details for your Lighthouse small group gathering.',
      action_url: '/my-lighthouse',
      action_label: 'View My Lighthouse',
      requires_action: false,
      assigned_to_me: false,
      created_at: g.confirmed_gathering_at || g.published_at || nowIso,
      read_at: null,
      resolved_at: null,
    });
  }

  const missing = Array.isArray(dashboardData.missing) ? dashboardData.missing : [];
  if (missing.length > 0) {
    items.push({
      id: 'member-profile-missing',
      category: 'profile',
      title: 'Complete your member profile',
      body: `A few profile details are still missing (${missing.slice(0, 4).join(', ')}). Keeping your profile up to date helps our pastoral team care for you.`,
      action_url: '/profile',
      action_label: 'Update Profile',
      requires_action: true,
      assigned_to_me: false,
      created_at: nowIso,
      read_at: null,
      resolved_at: null,
    });
  }

  const announcements = Array.isArray(dashboardData.announcements) ? dashboardData.announcements : [];
  for (const [index, ann] of announcements.entries()) {
    const id = ann?.id ?? index;
    items.push({
      id: `member-announcement-${id}`,
      category: 'announcement',
      title: ann?.title || 'Church Announcement',
      body: ann?.body || '',
      action_url: '/dashboard',
      action_label: 'View Dashboard',
      requires_action: false,
      assigned_to_me: false,
      created_at: ann?.published_at || ann?.created_at || nowIso,
      read_at: null,
      resolved_at: null,
    });
  }

  return items;
}

export function relativeInboxTime(isoString, now = new Date()) {
  if (!isoString) return '';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.round((now.getTime() - ts) / 1000);
  if (diffSec < 0) {
    const aheadMin = Math.round(Math.abs(diffSec) / 60);
    if (aheadMin < 60) return `In ${aheadMin}m`;
    const aheadHrs = Math.round(aheadMin / 60);
    if (aheadHrs < 24) return `In ${aheadHrs}h`;
    const aheadDays = Math.round(aheadHrs / 24);
    return `In ${aheadDays}d`;
  }
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return weeks === 1 ? '1w ago' : `${weeks}w ago`;
}
