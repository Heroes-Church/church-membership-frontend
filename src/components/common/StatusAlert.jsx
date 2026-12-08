import { CircleAlert, CheckCircle2, Info } from 'lucide-react';

const variants = {
  success: {
    icon: CheckCircle2,
    className: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    iconClassName: 'text-emerald-700',
    role: 'status',
  },
  info: {
    icon: Info,
    className: 'border-sky-200 bg-sky-50 text-sky-950',
    iconClassName: 'text-sky-700',
    role: 'status',
  },
  warning: {
    icon: CircleAlert,
    className: 'border-amber-200 bg-amber-50 text-amber-950',
    iconClassName: 'text-amber-700',
    role: 'alert',
  },
  error: {
    icon: CircleAlert,
    className: 'border-red-200 bg-red-50 text-red-950',
    iconClassName: 'text-red-700',
    role: 'alert',
  },
};

export default function StatusAlert({
  variant = 'info',
  title,
  description,
  children,
  action,
}) {
  const config = variants[variant] || variants.info;
  const Icon = config.icon;

  return (
    <div
      className={`flex items-start gap-4 rounded-xl border p-5 sm:p-6 ${config.className}`}
      role={config.role}
      aria-live={config.role === 'alert' ? 'assertive' : 'polite'}
    >
      <Icon aria-hidden="true" size={24} className={`mt-0.5 shrink-0 ${config.iconClassName}`} />
      <div className="min-w-0 flex-1">
        {title && <h2 className="text-base font-semibold leading-6">{title}</h2>}
        {description && <p className="mt-1 text-sm leading-6 opacity-85">{description}</p>}
        {children}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
