import Link from '@/components/ui/Link';
import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';

const SPECS = [
  { term: 'Patty', value: '180 g dry-aged' },
  { term: 'Cheese', value: 'Aged cheddar' },
  { term: 'Sauce', value: 'House smoke' },
  { term: 'Energy', value: '620 kcal' },
];

const DOTS = [
  { current: 'true', label: 'Burger 1' },
  { label: 'Burger 2' },
  { label: 'Burger 3' },
  { label: 'Burger 4' },
  { label: 'Burger 5' },
  { label: 'Burger 6' },
  { label: 'Burger 7' },
];

/** The 3D line-up: one burger in the middle, its neighbours beside it (engine/pages/burgers.js). */
export default function LineupSlider() {
  return (
    <section
      className="slider relative h-svh min-h-[600px] touch-pan-y short:min-h-0 overflow-hidden bg-ketchup text-paper select-none [--acc:#f2b32a]"
      data-bg="#c8231b"
      data-theme="dark"
      aria-roledescription="carousel"
      aria-label="Our burgers"
    >
      <span
        className="js-ghost ghost-word [--gc:currentColor] right-auto left-[22vw] bottom-[-2vw] text-[24vw] stack:left-[-2vw] stack:top-[9vh]"
        aria-hidden="true"
      >
        Classic
      </span>
      <p className="absolute top-[clamp(92px,14vh,130px)] left-pad z-[3] font-mono text-[12px] tracking-[.16em] uppercase stack:top-[74px] max-sm:hidden short:hidden">
        The line-up — <span className="js-idx">01</span> / <span className="js-total">07</span>
      </p>
      <div className="slide-info absolute top-1/2 left-pad z-[3] w-[min(31vw,480px)] -translate-y-[49%] short:-translate-y-[42%] stack:top-auto stack:right-pad stack:bottom-[84px] stack:w-auto stack:translate-y-0 short:w-[40vw]">
        <div className="mb-4 flex items-center gap-4 stack:mb-2 stack:gap-3 short:mb-2">
          <p
            data-reveal=""
            className="js-diet-now shrink-0 whitespace-nowrap inline-flex w-max items-center gap-2 rounded-full border-2 border-current/35 py-1 pr-3.5 pl-1.5 font-sans text-[14px] font-semibold tracking-[.05em] uppercase stack:text-[12px]"
          >
            <DietMark diet="nonveg" className="size-[20px] shrink-0" />
            Non-Veg
          </p>
          <p
            data-split="line"
            className="js-tag eyebrow max-sm:hidden short:hidden mb-0 stack:mb-0 stack:text-[11px] max-[360px]:hidden"
          >
            Bestseller · since day one
          </p>
        </div>
        <h1
          data-split="head"
          className="js-name font-display text-[clamp(72px,8.4vw,158px)] leading-[.84] uppercase stack:text-[clamp(50px,14.5vw,100px)] short:text-[14vh]"
        >
          BUNBITE
          <br />
          Classic<span className="text-[var(--acc)]">.</span>
        </h1>
        <p
          data-split="body"
          className="js-desc lede stack:my-3 stack:text-[15px] max-[360px]:text-[14px] max-[360px]:leading-[1.35]"
        >
          The one that started it all — smoke sauce, dry-aged beef, aged cheddar and the crisp stuff, on toasted
          brioche.
        </p>
        <p className="js-mini hidden font-mono text-[11px] tracking-[.1em] uppercase stack:mb-3 stack:block max-sm:!hidden">
          180 g dry-aged · Aged cheddar · 620 kcal
        </p>
        <div data-reveal="" className="flex flex-wrap items-center gap-5">
          <span className="js-price font-display text-[clamp(48px,4.4vw,72px)] leading-none">$11.99</span>
          <Link href="/customize?burger=classic" data-customize="classic" className="js-order btn-paper">
            Customize
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      <dl
        className="js-specs absolute top-1/2 right-pad z-[3] w-[min(23vw,320px)] -translate-y-[30%] stack:hidden short:hidden"
        aria-label="Specification"
      >
        {SPECS.map((spec) => (
          <div
            key={spec.term}
            className="spec-row flex items-baseline justify-between gap-4 border-b border-current/25 py-3 stack:flex-col stack:items-start stack:gap-0 stack:border-0 stack:py-0"
          >
            <dt className="font-mono text-[11px] tracking-[.14em] uppercase">{spec.term}</dt>
            <dd className="font-sans text-[17px] font-medium tracking-[.02em] uppercase stack:text-[14px]">
              {spec.value}
            </dd>
          </div>
        ))}
        <div className="spec-row flex items-center justify-between gap-4 py-3 stack:hidden">
          <dt className="font-mono text-[11px] tracking-[.14em] uppercase">Heat</dt>
          <dd className="flex gap-1.5">
            <i className="block size-2.5 rounded-full bg-[var(--acc)]" />
            <i className="block size-2.5 rounded-full border border-current opacity-40" />
            <i className="block size-2.5 rounded-full border border-current opacity-40" />
          </dd>
        </div>
      </dl>
      <button
        className="js-next-card absolute top-[18vh] right-[calc(var(--spacing-pad)+15vw)] z-[3] text-right stack:hidden"
        aria-label="Next burger"
      >
        <span className="block font-mono text-[11px] tracking-[.16em] uppercase">
          Next <Icon name="north_east" className="size-[1.35em]" />
        </span>
        <span className="js-next-name block font-display text-[clamp(26px,2.2vw,36px)] leading-none uppercase stack:text-[22px]">
          <DietMark diet="nonveg" className="mr-2 inline size-[.62em] align-[.02em] shrink-0" />
          Double Smash
        </span>
      </button>
      <button
        className="js-prev-card absolute bottom-[7vh] left-[17vw] z-[3] text-left stack:hidden short:hidden"
        aria-label="Previous burger"
      >
        <span className="block font-mono text-[11px] tracking-[.16em] uppercase">
          <Icon name="south_west" className="size-[1.35em]" /> Previous
        </span>
        <span className="js-prev-name block font-display text-[clamp(26px,2.2vw,36px)] leading-none uppercase">
          <DietMark diet="veg" className="mr-2 inline size-[.62em] align-[.02em] shrink-0" />
          Forest Melt
        </span>
      </button>
      <div className="slider-ctrl absolute bottom-8 left-1/2 z-[4] flex -translate-x-1/2 items-center gap-4 stack:bottom-6">
        <button
          className="js-btn-prev grid size-11 place-items-center rounded-full border-2 border-current/60 transition-colors duration-300 hover:bg-current/15"
          aria-label="Previous burger"
        >
          <Icon name="chevron_left" className="size-[21px]" />
        </button>
        <div className="flex items-center gap-2">
          {DOTS.map((dot) => (
            <button
              key={dot.label}
              className="js-bar relative h-[3px] w-6 max-sm:w-4 overflow-hidden rounded-full bg-current/30 transition-[width] duration-500 ease-expo aria-[current=true]:w-12 max-sm:aria-[current=true]:w-9"
              aria-label={dot.label}
              aria-current={dot.current}
            >
              <i className="absolute inset-0 block origin-left scale-x-0 bg-current" />
            </button>
          ))}
        </div>
        <button
          className="js-btn-next grid size-11 place-items-center rounded-full border-2 border-current/60 transition-colors duration-300 hover:bg-current/15"
          aria-label="Next burger"
        >
          <Icon name="chevron_right" className="size-[21px]" />
        </button>
      </div>
    </section>
  );
}
