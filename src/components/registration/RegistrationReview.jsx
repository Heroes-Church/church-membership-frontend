export const ReviewSection = ({ title, onEdit, children }) => (
  <section className="grid gap-4 border-b border-gray-200 py-5 last:border-b-0">
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
      <button
        type="button"
        onClick={onEdit}
        className="text-xs font-semibold text-heroes-green hover:underline"
      >
        Edit
      </button>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">{children}</div>
  </section>
);

export const ReviewValue = ({ label, value }) => (
  <div className="min-w-0">
    <p className="mb-1 text-[11px] text-gray-500">{label}</p>
    <p className="break-words text-sm text-gray-800">{value || 'Not provided'}</p>
  </div>
);
