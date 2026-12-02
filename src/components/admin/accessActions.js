const actions = {
  'member-follow-ups.view-status': ['Member follow-up', 'View attendance and follow-up status'],
  'member-follow-ups.view-details': ['Member follow-up', 'View follow-up case details'],
  'member-follow-ups.manage-assigned': ['Member follow-up', 'Manage assigned follow-up cases'],
  'member-follow-ups.manage-all': ['Member follow-up', 'Manage all church follow-up cases'],
  'member-follow-ups.manage-coverage': ['Member follow-up', 'Certify attendance coverage'],
  'membership-status.review': ['Member follow-up', 'Review referred follow-up cases'],
  'GET api/v1/members': ['Members', 'View the member directory'],
  'GET api/v1/members/{user}': ['Members', 'Open a profile in the member directory'],
  'PATCH api/v1/members/{user}': ['Members', 'Edit member profiles'],
  'GET api/v1/users/{user}/member-profile': ['Members', 'View a profile from account details'],
  'GET api/v1/family-groups': ['Family groups', 'View the family group list'],
  'GET api/v1/family-groups/{familyGroup}': ['Family groups', 'Open family group details'],
  'POST api/v1/family-groups': ['Family groups', 'Create family groups'],
  'PUT api/v1/family-groups/{familyGroup}': ['Family groups', 'Save all family group details'],
  'PATCH api/v1/family-groups/{familyGroup}': ['Family groups', 'Edit individual family group details'],
  'DELETE api/v1/family-groups/{familyGroup}': ['Family groups', 'Delete family groups'],
  'POST api/v1/family-groups/{familyGroup}/members': ['Family groups', 'Add people to family groups'],
  'DELETE api/v1/family-groups/{familyGroup}/members/{memberProfile}': ['Family groups', 'Remove people from family groups'],
  'GET api/v1/attendance/sessions': ['Attendance', 'View the attendance session list'],
  'GET api/v1/attendance/sessions/{attendanceSession}': ['Attendance', 'Open attendance session details'],
  'GET api/v1/attendance/sessions/{attendanceSession}/records': ['Attendance', 'View attendance records'],
  'POST api/v1/attendance/sessions': ['Attendance', 'Open attendance sessions'],
  'POST api/v1/attendance/sessions/{attendanceSession}/check-ins': ['Attendance', 'Check people in'],
  'PATCH api/v1/attendance/sessions/{attendanceSession}/close': ['Attendance', 'Close attendance sessions'],
  'PATCH api/v1/church-settings': ['Church settings', 'Edit church settings'],
};

export function describeAction(route) {
  const [group, label] = actions[route] || ['Other actions', route];
  return { group, label };
}

export const roleDescriptions = {
  Guest: 'For newcomers who are getting started.',
  Member: 'For people who have completed the membership process.',
  Leader: 'For members serving in church leadership.',
};
