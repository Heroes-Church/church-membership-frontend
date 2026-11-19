const inputClassName =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/20';

const labelClassName = 'grid min-w-0 gap-2 text-xs font-medium text-gray-700';
const requiredMark = <span className="text-red-600">*</span>;

const PasswordField = ({ label, value, onChange, visible, onToggle }) => (
  <label className={labelClassName}>
    <span>
      {label} {requiredMark}
    </span>
    <span className="relative block">
      <input
        className={`${inputClassName} pr-11`}
        type={visible ? 'text' : 'password'}
        autoComplete="new-password"
        placeholder="Minimum of 8 characters"
        value={value}
        onChange={onChange}
        required
      />
      <button
        type="button"
        className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-700"
        onClick={onToggle}
        aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        aria-pressed={visible}
      >
        {visible ? (
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.6 4.3 9.5 6-.4.8-1.2 1.8-2.2 2.8M6.2 6.2C3.9 7.6 2.8 9.6 2.5 11c.9 1.7 4.3 6 9.5 6 1 0 1.9-.2 2.7-.5" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        )}
      </button>
    </span>
  </label>
);

const AccountCreationFields = ({
  formData,
  updateField,
  isPasswordVisible,
  onTogglePassword,
  isConfirmPasswordVisible,
  onToggleConfirmPassword,
  includeName = false,
}) => (
  <div className="grid max-w-3xl gap-6">
    {includeName && (
      <label className={labelClassName}>
        <span>
          Full Name {requiredMark}
        </span>
        <input
          className={inputClassName}
          type="text"
          autoComplete="name"
          placeholder="Juan Dela Cruz"
          value={formData.name}
          onChange={updateField('name')}
          required
        />
      </label>
    )}

    <label className={labelClassName}>
      <span>
        Email Address {requiredMark}
      </span>
      <input
        className={inputClassName}
        type="email"
        autoComplete="email"
        placeholder="Email"
        value={formData.email}
        onChange={updateField('email')}
        required
      />
    </label>

    <div className="grid gap-5 md:grid-cols-2">
      <PasswordField
        label="Password"
        value={formData.password}
        onChange={updateField('password')}
        visible={isPasswordVisible}
        onToggle={onTogglePassword}
      />
      <PasswordField
        label="Confirm Password"
        value={formData.confirmPassword}
        onChange={updateField('confirmPassword')}
        visible={isConfirmPasswordVisible}
        onToggle={onToggleConfirmPassword}
      />
    </div>

    <label className="flex items-start gap-2 text-xs text-gray-600">
      <input
        className="mt-0.5 accent-heroes-green"
        type="checkbox"
        checked={formData.termsAccepted}
        onChange={updateField('termsAccepted')}
      />
      <span>
        I have read and agree to the{' '}
        <span className="font-medium text-heroes-green underline">
          terms and conditions
        </span>
        .
      </span>
    </label>
  </div>
);

export default AccountCreationFields;
