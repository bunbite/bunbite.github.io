/** The food mark: a green dot for veg, a brown triangle for non-veg. `decorative` when the word stands beside it. */
export default function DietMark({ diet, className, decorative = false }) {
  const veg = diet === 'veg';
  const color = veg ? '#1d7a3c' : '#a3271b';
  const role = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': veg ? 'Veg' : 'Non-Veg' };
  return (
    <svg viewBox="0 0 20 20" className={className} {...role}>
      <rect x="1.2" y="1.2" width="17.6" height="17.6" rx="3" fill="#f4ecdd" stroke={color} strokeWidth="2.2" />
      {veg ? <circle cx="10" cy="10" r="4.4" fill={color} /> : <path d="M10 5.2l5 8.8H5z" fill={color} />}
    </svg>
  );
}
