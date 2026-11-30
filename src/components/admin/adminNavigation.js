import {
  Bot,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  Church,
  HeartHandshake,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';

export const adminNavigationSections = [
  {
    title: null,
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Newcomers', to: '/admin/members', icon: UserRoundPlus },
      { label: 'Serving Requests', to: null, icon: ClipboardList },
      { label: 'Attendance', to: null, icon: CalendarCheck },
    ],
  },
  {
    title: 'Community',
    items: [
      { label: 'Members', to: '/members', icon: UsersRound },
      { label: 'Ministry', to: null, icon: Sparkles },
      { label: 'Lighthouse', to: null, icon: Church },
    ],
  },
  {
    title: 'Information',
    items: [
      { label: 'Event', to: null, icon: CalendarDays },
      { label: 'Announcements', to: null, icon: Megaphone },
      { label: 'Reports & Analytics', to: null, icon: ChartNoAxesCombined },
    ],
  },
  {
    title: 'Support & Chat',
    items: [
      { label: 'Messages', to: null, icon: MessagesSquare },
      { label: 'Counseling', to: null, icon: HeartHandshake },
      { label: 'ChatBot', to: null, icon: Bot },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Roles & Permissions', to: '/admin/access', icon: ShieldCheck },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: ScrollText },
      { label: 'Church Settings', to: '/settings', icon: Settings },
    ],
  },
];
