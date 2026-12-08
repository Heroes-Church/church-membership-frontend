import {
  Bot,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  Church,
  ClipboardList,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';

export const adminNavigationSections = [
  {
    title: 'MAIN',
    collapsible: false,
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Inbox', to: null, icon: Inbox },
    ],
  },
  {
    title: 'People & Operations',
    icon: UsersRound,
    defaultExpanded: true,
    items: [
      { label: 'Member Management', to: '/admin/members', icon: UserRoundPlus },
      { label: 'Serving Requests', to: null, icon: ClipboardList },
      { label: 'Attendance', to: '/admin/attendance', icon: CalendarCheck },
    ],
  },
  {
    title: 'Information & Events',
    icon: CalendarDays,
    dividerBefore: true,
    defaultExpanded: true,
    items: [
      { label: 'Events', to: null, icon: CalendarDays },
      { label: 'Announcements', to: null, icon: Megaphone },
      { label: 'Reports & Analytics', to: null, icon: ChartNoAxesCombined },
    ],
  },
  {
    title: 'Care & Support',
    icon: MessagesSquare,
    items: [
      { label: 'Messages', to: null, icon: MessagesSquare },
      { label: 'Counseling', to: null, icon: HeartHandshake },
      { label: 'ChatBot', to: null, icon: Bot },
    ],
  },
  {
    title: 'System',
    icon: Settings,
    dividerBefore: true,
    items: [
      { label: 'Roles & Permissions', to: '/admin/access', icon: ShieldCheck },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: ScrollText },
      { label: 'Church Settings', to: '/settings', icon: Church },
    ],
  },
];
