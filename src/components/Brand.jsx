import './brand.css';

// Logo + name for the student screens (the dock, and the top of the Dashboard on a phone). The teacher sidebar has its own.
export default function Brand({ className = '' }) {
  return (
    <span className={`brand ${className}`}>
      <span className="brand__mark"><img src="/logo.png?v=4" alt="" /></span>
      <span className="brand__name">Secret<br />Study</span>
    </span>
  );
}
