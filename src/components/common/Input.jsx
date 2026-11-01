import React from 'react';

const Input = ({ label, type, placeholder, value, onChange, required }) => {
  return (
    <div className="flex flex-col gap-2 mb-4">
      {label && <label className="text-sm font-semibold text-gray-700">{label}</label>}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="p-3 border border-gray-300 rounded-md focus:outline-none focus:border-heroes-green"
      />
    </div>
  );
};

export default Input;