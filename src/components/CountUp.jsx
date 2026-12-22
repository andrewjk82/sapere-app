import useCountUp from '../hooks/useCountUp';

export default function CountUp({ value, intro, delay }) {
  return <span className="count-up">{useCountUp(value, intro, delay).toLocaleString()}</span>;
}
