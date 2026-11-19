import { useId } from 'react';

const Input = ({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  required,
  autoComplete,
  rightAdornment,
  className = '',
}) => {
  const generatedId = useId();

  return (
    <div className="mb-4 flex flex-col gap-2">
      {label && (
        <label
          htmlFor={generatedId}
          className="text-sm font-medium text-gray-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={generatedId}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={required}
          autoComplete={autoComplete}
          className={`w-full rounded-md border border-gray-300 bg-white px-3 py-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-heroes-green focus:outline-none focus:ring-2 focus:ring-heroes-green/20 ${rightAdornment ? 'pr-12' : ''} ${className}`}
        />
        {rightAdornment && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            {rightAdornment}
          </div>
        )}
      </div>
    </div>
  );
};

export default Input;