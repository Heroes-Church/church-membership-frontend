import Spinner from './Spinner';

const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  isLoading = false,
  loadingLabel = 'Please wait',
}) => {
  const baseStyle =
    'w-full rounded-full py-3 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-heroes-green disabled:cursor-not-allowed disabled:opacity-60';
  const variants = {
    primary: 'bg-heroes-green text-white hover:opacity-90',
    outline:
      'border border-heroes-green bg-white text-heroes-green hover:bg-heroes-light',
    ghost: 'bg-transparent text-heroes-green hover:bg-heroes-light',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${baseStyle} ${variants[variant] || variants.primary}`}
      disabled={disabled}
      aria-busy={isLoading}
    >
      {isLoading ? (
        <>
          <Spinner className="h-5 w-5" />
          <span className="sr-only">{loadingLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
};

export default Button;