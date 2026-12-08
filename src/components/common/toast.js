const toastEvent = 'heroes-app-toast';

export function showToast({ title, description, variant = 'success' }) {
  if (typeof window === 'undefined' || typeof title !== 'string' || !title.trim()) {
    return;
  }

  window.dispatchEvent(new CustomEvent(toastEvent, {
    detail: {
      title: title.trim(),
      description: typeof description === 'string' ? description : '',
      variant: ['success', 'info', 'error'].includes(variant) ? variant : 'info',
    },
  }));
}

export { toastEvent };
