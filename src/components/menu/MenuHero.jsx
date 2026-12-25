import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const JUMPS = [
  { iconClass: 'size-5', chip: 'burgers', label: 'Burgers', icon: 'lunch_dining' },
  { iconClass: 'size-5', chip: 'fries', label: 'Fries', icon: 'fastfood' },
  { iconClass: 'size-5', chip: 'drinks', label: 'Drinks', icon: 'local_drink' },
  { iconClass: 'size-5', chip: 'sides', label: 'Sides', icon: 'tapas' },
  { chip: 'dips', label: 'Dips', icon: 'water_drop' },
  { chip: 'desserts', label: 'Desserts', icon: 'icecream' },
];

/** Title and jump links. */
export default function MenuHero() {
  return (
    <section
      className="relative overflow-hidden bg-paper px-pad pt-[clamp(140px,24vh,230px)] pb-16 max-sm:pt-[104px] max-sm:pb-7 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Menu
      </span>
      <div className="relative z-[3]">
        <p data-edit="menu.1" data-split="line" className="eyebrow">
          Made to order · 12 min
        </p>
        <h1 data-edit="menu.2" data-split="head" className="t-hero">
          The{' '}
          <span className="whitespace-nowrap">
            menu<span className="dot">.</span>
          </span>
        </h1>
        <p
          data-edit="menu.3"
          data-split="body"
          className="lede text-ink/80"
          data-veg-html="Four veg burgers built one layer at a time, hot fries, cold drinks and good things on the side. All made the moment you order."
        >
          Eight burgers built one layer at a time, hot fries, cold drinks and good things on the side. All made the
          moment you order.
        </p>
        <nav data-reveal="" className="js-chips mt-8 flex flex-wrap gap-2" aria-label="Menu categories">
          {JUMPS.map((jump) => (
            <a
              key={jump.chip}
              href={`#${jump.chip}`}
              data-chip={jump.chip}
              className="btn-mag inline-flex h-11 items-center gap-2 rounded-full border-2 border-ink/20 px-5 font-sans text-[15px] font-semibold tracking-[.05em] uppercase transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper stack:h-10 stack:px-4 stack:text-[13px]"
            >
              <Icon name={jump.icon} className={jump.iconClass} />
              {jump.label}
            </a>
          ))}
          <Link
            href="/combos"
            data-chip="combos"
            className="btn-mag inline-flex h-11 items-center gap-2 rounded-full border-2 border-ink/20 px-5 font-sans text-[15px] font-semibold tracking-[.05em] uppercase transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper stack:h-10 stack:px-4 stack:text-[13px]"
          >
            <Icon name="takeout_dining" className="size-5" />
            Combos
          </Link>
          <Link
            href="/kids"
            data-chip="kids"
            className="btn-mag inline-flex h-11 items-center gap-2 rounded-full border-2 border-ink/20 px-5 font-sans text-[15px] font-semibold tracking-[.05em] uppercase transition-colors duration-300 hover:border-ink hover:bg-ink hover:text-paper stack:h-10 stack:px-4 stack:text-[13px]"
          >
            <Icon name="toys" className="size-5" />
            Kids
          </Link>
        </nav>
        <button
          type="button"
          className="js-allergy-open mt-4 inline-flex min-h-11 items-center gap-2 font-sans text-[16px] font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup"
          data-reveal=""
        >
          <Icon name="warning" className="size-5" />
          Allergies? Mark them on the menu
        </button>
      </div>
    </section>
  );
}
