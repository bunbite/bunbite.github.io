import Icon from './Icon';

const MENU_WORDS = [
  'Smash burgers',
  'Hand-cut fries',
  'Thick shakes',
  'Smoke sauce',
  { text: 'Dry-aged beef', veg: 'Grilled halloumi' },
  'Aged cheddar',
  'Toasted brioche',
  'Made to order',
];
const TONE = {
  ink: { band: 'bg-ink text-paper', star: 'text-mustard' },
  mustard: { band: 'bg-mustard text-ink', star: 'text-ketchup' },
};

/** The band of words that runs between two sections. The words stand there twice, so the loop has no gap. */
export default function Ticker({ words = MENU_WORDS, tone = 'ink' }) {
  const { band, star } = TONE[tone];
  return (
    <div className={`ticker relative z-[3] overflow-hidden ${band} py-4`} aria-hidden="true">
      <div className="ticker-track flex w-max font-display text-[clamp(30px,3.4vw,52px)] leading-none uppercase">
        {[...words, ...words].map((word, i) => (
          <span key={i} className="flex items-center gap-8 px-4">
            <span data-veg-html={word.veg}>{word.text || word}</span>
            <Icon name="star-fill" className={`size-[.8em] ${star}`} />
          </span>
        ))}
      </div>
    </div>
  );
}
