const actions = {
  'member-follow-ups.view-status': ['Member follow-up', 'View attendance and follow-up status'],
  'member-follow-ups.view-details': ['Member follow-up', 'View follow-up case details'],
  'member-follow-ups.manage-assigned': ['Member follow-up', 'Manage assigned follow-up cases'],
  'member-follow-ups.manage-all': ['Member follow-up', 'Manage all church follow-up cases'],
  'member-follow-ups.manage-coverage': ['Member follow-up', 'Certify attendance coverage'],
  'membership-status.review': ['Member follow-up', 'Review referred follow-up cases'],
  'visitors.view': ['Guests & Newcomers', 'View visitors'],
  'visitors.view-contact': ['Guests & Newcomers', 'View visitor contact details'],
  'visitors.classify': ['Guests & Newcomers', 'Update visitor classification'],
  'visitors.create': ['Guests & Newcomers', 'Register visitors'],
  'visitors.update': ['Guests & Newcomers', 'Edit visitor profiles'],
  'visitors.archive': ['Guests & Newcomers', 'Archive visitors'],
  'visitors.restore': ['Guests & Newcomers', 'Restore visitors'],
  'visitors.provision-account': ['Guests & Newcomers', 'Provision visitor accounts'],
  'visitors.link-account': ['Guests & Newcomers', 'Request and approve account links'],
  'visitors.view-link-history': ['Guests & Newcomers', 'View account link history'],
  'membership-enrollments.create': ['Membership Process', 'Record willingness and enroll visitors'],
  'membership-enrollments.view': ['Membership Process', 'View membership enrollment progress'],
  'membership-enrollments.verify': ['Membership Process', 'Verify membership stage requirements'],
  'membership-enrollments.manage-progress': ['Membership Process', 'Manage membership stage progression'],
  'membership-enrollments.refer': ['Membership Process', 'Refer applications for membership review'],
  'membership-enrollments.review': ['Membership Process', 'View the membership review queue'],
  'membership-enrollments.assign': ['Membership Process', 'Assign enrollment staff'],
  'membership-workflow.configure': ['Membership Process', 'Configure workflow drafts'],
  'membership-workflow.activate': ['Membership Process', 'Activate a workflow revision'],
  'members.view': ['Member Management', 'View the member directory'],
  'members.create': ['Member Management', 'Add members'],
  'members.update': ['Member Management', 'Update member profiles'],
  'members.delete': ['Member Management', 'Delete members'],
  'members.archive': ['Member Management', 'Archive members'],
  'members.restore': ['Member Management', 'Restore members'],
  'users.view': ['User Management', 'View user accounts'],
  'users.create': ['User Management', 'Add user accounts'],
  'users.update': ['User Management', 'Update user accounts'],
  'users.delete': ['User Management', 'Delete user accounts'],
  'roles.manage': ['Roles & Permissions', 'Manage roles and permissions'],
  'family-groups.view': ['Family Groups', 'View family groups'],
  'family-groups.manage': ['Family Groups', 'Manage family groups'],
  'settings.manage': ['Church Settings', 'Manage church settings'],
  'GET api/v1/members': ['Member Management', 'View the member directory'],
  'GET api/v1/members/{user}': ['Member Management', 'Open a profile in the member directory'],
  'PATCH api/v1/members/{user}': ['Member Management', 'Edit member profiles'],
  'GET api/v1/users/{user}/member-profile': ['Member Management', 'View a profile from account details'],
  'GET api/v1/family-groups': ['Family Groups', 'View the family group list'],
  'GET api/v1/family-groups/{familyGroup}': ['Family Groups', 'Open family group details'],
  'POST api/v1/family-groups': ['Family Groups', 'Create family groups'],
  'PUT api/v1/family-groups/{familyGroup}': ['Family Groups', 'Save all family group details'],
  'PATCH api/v1/family-groups/{familyGroup}': ['Family Groups', 'Edit individual family group details'],
  'DELETE api/v1/family-groups/{familyGroup}': ['Family Groups', 'Delete family groups'],
  'POST api/v1/family-groups/{familyGroup}/members': ['Family Groups', 'Add people to family groups'],
  'DELETE api/v1/family-groups/{familyGroup}/members/{memberProfile}': ['Family Groups', 'Remove people from family groups'],
  'GET api/v1/attendance/sessions': ['Attendance', 'View the attendance session list'],
  'GET api/v1/attendance/sessions/{attendanceSession}': ['Attendance', 'Open attendance session details'],
  'GET api/v1/attendance/sessions/{attendanceSession}/records': ['Attendance', 'View attendance records'],
  'DELETE api/v1/attendance/sessions/{attendanceSession}/records/{record}': ['Attendance', 'Remove attendance records'],
  'POST api/v1/attendance/sessions': ['Attendance', 'Open attendance sessions'],
  'POST api/v1/attendance/sessions/{attendanceSession}/check-ins': ['Attendance', 'Check people in'],
  'PATCH api/v1/attendance/sessions/{attendanceSession}/close': ['Attendance', 'Close attendance sessions'],
  'POST api/v1/attendance/sessions/{attendanceSession}/public-link': ['Attendance', 'Create session check-in links'],
  'DELETE api/v1/attendance/sessions/{attendanceSession}': ['Attendance', 'Delete empty attendance sessions'],
  'GET api/v1/attendance/recurring-schedules': ['Attendance', 'View recurring attendance schedules'],
  'POST api/v1/attendance/recurring-schedules': ['Attendance', 'Create recurring attendance schedules'],
  'PATCH api/v1/attendance/recurring-schedules/{schedule}': ['Attendance', 'Update recurring attendance schedules'],
  'PATCH api/v1/church-settings': ['Church Settings', 'Edit church settings'],
};

export function describeAction(route) {
  const [group, label] = actions[route] || ['Other actions', route];
  return { group, label };
}

const permissionGroups = {
  members: 'Member Management',
  users: 'User Management',
  'family-groups': 'Family Groups',
  attendance: 'Attendance',
  profile: 'Profile',
  settings: 'Church Settings',
  roles: 'Roles & Permissions',
  ministries: 'Ministries',
  visitors: 'Guests & Newcomers',
  'membership-enrollments': 'Membership Process',
  'membership-workflow': 'Membership Process',
  'member-follow-ups': 'Member Follow-up',
  'membership-status': 'Member Follow-up',
};

const permissionActions = {
  view: 'View',
  'view-own': 'View',
  'view-contact': 'View',
  'view-details': 'View',
  'view-link-history': 'View',
  'view-status': 'View',
  create: 'Add',
  update: 'Update',
  delete: 'Delete',
  archive: 'Archive',
  restore: 'Restore',
  manage: 'Manage',
  'manage-all': 'Manage',
  'manage-assigned': 'Manage',
  'manage-coverage': 'Manage',
  'manage-progress': 'Manage',
  verify: 'Verify',
  review: 'Review',
  assign: 'Assign',
  refer: 'Refer',
  record: 'Record',
  issue: 'Issue',
  revoke: 'Revoke',
  configure: 'Configure',
  activate: 'Activate',
  classify: 'Update',
  correct: 'Update',
  register: 'Add',
  provision: 'Add',
  link: 'Manage',
  'provision-account': 'Add',
  'link-account': 'Manage',
};

const methodActions = {
  GET: 'View',
  POST: 'Add',
  PUT: 'Update',
  PATCH: 'Update',
  DELETE: 'Delete',
};

const genericPermissionLabels = new Set([
  ...Object.keys(permissionActions),
  ...Object.values(permissionActions).map(action => action.toLowerCase()),
]);

function permissionNameParts(route) {
  if (!route.includes('.') || route.includes(' ')) return null;
  return route.split('.');
}

function operationFor(action) {
  if (permissionActions[action]) return permissionActions[action];
  const prefix = Object.keys(permissionActions).find(candidate => action.startsWith(`${candidate}-`));
  return prefix ? permissionActions[prefix] : null;
}

function getPermissionGroup(route, fallback) {
  if (fallback !== 'Other actions') return fallback;
  const parts = permissionNameParts(route);
  if (parts) return permissionGroups[parts[0]] || fallback;

  const apiRoute = route.match(/^(?:GET|POST|PUT|PATCH|DELETE)\s+api\/v1\/([a-z-]+)/i);
  return apiRoute ? permissionGroups[apiRoute[1]] || fallback : fallback;
}

export function describePermission(permission) {
  const route = permission.route || '';
  const action = describeAction(route);
  const permissionName = permissionNameParts(route);
  const apiRoute = route.match(/^(GET|POST|PUT|PATCH|DELETE)\s+api\/v1\//i);
  const operation = permissionName
    ? operationFor(permissionName[permissionName.length - 1])
    : apiRoute
      ? methodActions[apiRoute[1].toUpperCase()]
      : null;
  const rawLabel = permission.label?.trim() || '';
  const description = rawLabel && !genericPermissionLabels.has(rawLabel.toLowerCase())
    ? rawLabel
    : action.label !== route
      ? action.label
      : '';
  const detail = operation && description.toLowerCase().startsWith(`${operation.toLowerCase()} `)
    ? description.slice(operation.length).replace(/^the\s+/i, '').trim()
    : description;

  return {
    group: getPermissionGroup(route, action.group),
    label: operation || permission.label,
    description: detail,
  };
}

export const roleDescriptions = {
  Guest: 'For newcomers who are getting started.',
  Member: 'For people who have completed the membership process.',
  Leader: 'For members serving in church leadership.',
};
