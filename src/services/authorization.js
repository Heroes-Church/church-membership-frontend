import { enrollmentPermissions as enrollment } from './membershipEnrollmentApi.js';

export const workspaceRoutes = [
  '/admin/members', '/admin/attendance', '/admin/ministries', '/admin/lighthouses',
  '/admin/reports', '/admin/access', '/admin/audit-logs', '/settings',
];

export function normalizeUser(response) {
  if (!response?.user) return null;
  const modules = response.modules ?? {};
  return {
    ...response.user,
    modules: {
      ...modules,
      ministries: modules.ministries ?? response.can_access_ministries === true,
      members: modules.members ?? response.can_view_members === true,
    },
    effectivePermissions: Array.isArray(response.effective_permissions) ? response.effective_permissions : [],
    ministryEntryActions: response.ministry_entry_actions ?? {},
  };
}

export function memberSections(user) {
  const permissions = user.effectivePermissions;
  return {
    directory: permissions.includes('members.view') || permissions.includes('members.create'),
    visitors: permissions.includes(enrollment.visitors),
    process: [enrollment.view, enrollment.review, enrollment.configure, enrollment.activate]
      .some(permission => permissions.includes(permission)),
  };
}

export function permitsRoute(user, pathname) {
  if (!user) return false;
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  const modules = user.modules;
  if (/^\/admin\/ministries(?:\/[^/]+)?$/.test(path)) {
    return path === '/admin/ministries'
      ? modules.ministries === true || modules.ministry_operations === true
      : modules.ministries === true && modules.ministry_detail !== false;
  }

  if (/^\/admin\/lighthouses(?:\/[^/]+)?$/.test(path)) {
    return modules.lighthouses === true;
  }

  switch (path) {
    case '/admin/members': return Object.values(memberSections(user)).some(Boolean);
    case '/admin/attendance': return modules.attendance === true;
    case '/admin/attendance/kiosk': return modules.attendance_kiosk === true;
    case '/admin/access': return modules.access_management === true;
    case '/admin/audit-logs': return modules.audit === true;
    case '/admin/reports': return modules.reports === true;
    case '/settings': return modules.settings === true;
    case '/members': return modules.members === true;
    case '/church-id': return modules.church_id === true;
    case '/dashboard':
    case '/inbox':
    case '/profile':
    case '/my-ministries':
    case '/my-lighthouse':
    case '/account/link-requests': return true;
    default: return false;
  }
}
