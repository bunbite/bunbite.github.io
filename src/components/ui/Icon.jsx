/** A Google Material Symbol (Rounded, weight 600). Names: https://fonts.google.com/icons, with "-fill" for the filled version.
    The shapes are in src/data/icons.js. After using a new name run `npm run icons`. In the engine: icon('close') from core/icon.js. */
export default function Icon({ name, className = '' }) {
  return (
    <svg className={`ms ${className}`.trim()} aria-hidden="true">
      <use href={`#ms-${name}`} />
    </svg>
  );
}
