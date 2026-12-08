import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { toastEvent } from './toast';

const variants = {
  success: { icon: CheckCircle2, className: 'border-emerald-200 text-emerald-950', iconClassName: 'text-emerald-700' },
  info: { icon: Info, className: 'border-sky-200 text-sky-950', iconClassName: 'text-sky-700' },
  error: { icon: Info, className: 'border-red-200 text-red-950', iconClassName: 'text-red-700' },
};

export default function ToastViewport() {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());

  useEffect(() => {
    const activeTimers = timers.current;

    function dismiss(id) {
      const timer = activeTimers.get(id);
      if (timer) window.clearTimeout(timer);
      activeTimers.delete(id);
      setToasts((current) => current.filter((item) => item.id !== id));
    }

    function receive(event) {
      const detail = event.detail;
      if (!detail?.title) return;
      const id = nextId.current + 1;
      nextId.current = id;
      setToasts((current) => [...current, { ...detail, id }].slice(-4));
      activeTimers.set(id, window.setTimeout(() => dismiss(id), 5500));
    }

    window.addEventListener(toastEvent, receive);
    return () => {
      window.removeEventListener(toastEvent, receive);
      activeTimers.forEach((timer) => window.clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  function dismiss(id) {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((item) => item.id !== id));
  }

  if (!toasts.length) return null;

  return (
    <div
      className="fixed right-4 top-4 z-[100] flex w-[min(26rem,calc(100vw-2rem))] flex-col gap-3"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Notifications"
    >
      {toasts.map((item) => {
        const config = variants[item.variant] || variants.info;
        const Icon = config.icon;
        return (
          <div
            key={item.id}
            role={item.variant === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg ${config.className}`}
          >
            <Icon aria-hidden="true" size={21} className={`mt-0.5 shrink-0 ${config.iconClassName}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{item.title}</p>
              {item.description && <p className="mt-1 text-sm leading-5 text-gray-600">{item.description}</p>}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(item.id)}
              className="grid size-7 shrink-0 place-items-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
