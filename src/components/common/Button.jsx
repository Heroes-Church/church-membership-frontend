const Button = ({ children, onClick, type = "button", variant = "primary", disabled = false }) => {
  const baseStyle = "w-full py-3 rounded-md font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
  const variants = {
    primary: "bg-green-700 text-white hover:bg-green-800",
    outline: "border-2 border-green-700 text-green-700 hover:bg-green-50"
  };

  return (
    <button type={type} onClick={onClick} className={`${baseStyle} ${variants[variant]}`} disabled={disabled}>
      {children}
    </button>
  );
};

export default Button;