const Skeleton = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`block animate-pulse rounded bg-gray-200 motion-reduce:animate-none ${className}`}
  />
);

export default Skeleton;
