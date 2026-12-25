import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** 1 · Built in layers */
export default function CraftSection() {
  return (
    <section
      id="craft"
      className="sec relative flex min-h-svh items-center overflow-hidden px-pad pt-[120px] pb-[110px] stack:items-end stack:pt-0 stack:pb-[104px] short:pt-20 short:pb-[70px] bg-paper text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Layers
      </span>
      <div className="relative z-[3] max-w-[min(560px,44vw)] max-lg:max-w-[48vw] stack:max-w-[560px]">
        <p data-edit="home.1" data-split="line" className="eyebrow">
          Smash burgers · Est. 2026 · New York
        </p>
        <h1 data-edit="home.2" data-split="head" className="t-hero">
          Built in
          <br />
          <span className="whitespace-nowrap">
            layers<span className="dot">.</span>
          </span>
        </h1>
        <p data-edit="home.3" data-split="body" className="lede text-ink/80">
          Every BUNBITE burger starts with one toasted brioche base — and earns every layer after it.
        </p>
        <div data-reveal="" className="picks-inline mb-4 hidden stack:flex short:hidden">
          <div className="js-pick" data-pick="bun" />
        </div>
        <div data-reveal="" className="flex flex-wrap items-center gap-3">
          <Link href="/menu" data-order="classic" className="pill btn-red">
            Order now
            <Icon name="arrow_forward" />
          </Link>
          <Link href="/menu" className="pill btn-line">
            See the menu
          </Link>
        </div>
      </div>
      {/* rotating sticker */}
      <div
        className="badge absolute top-[20vh] left-[47vw] z-[3] size-[132px] max-lg:left-auto max-lg:right-[6vw] stack:hidden short:hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 200" className="spin-slow absolute inset-0 size-full">
          <defs>
            <path id="ring" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
          </defs>{' '}
          <circle cx="100" cy="100" r="98" fill="#c8231b" />
          <text fontFamily="Space Mono" fontSize="15" fontWeight="700" letterSpacing="3.2" fill="#f4ecdd">
            <textPath href="#ring">MADE TO ORDER · 12 MIN · SMASHED FRESH ·</textPath>
          </text>
        </svg>
        <span className="absolute inset-0 grid place-items-center font-marker text-[38px] leading-none text-mustard -rotate-12">
          #1
        </span>
      </div>
      <div
        data-tag="heel"
        className="note absolute right-[12vw] bottom-[23vh] text-ink z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden"
      >
        <span className="row-span-2 font-display text-[34px] leading-none" data-split="line">
          01
        </span>
        <span className="font-semibold tracking-[.04em] uppercase" data-split="line">
          Brioche heel
        </span>
        <span className="font-mono text-[11px] tracking-[.08em] uppercase opacity-70" data-split="line">
          Butter-toasted · 2 min
        </span>
        <div data-reveal="" className="absolute top-full right-[calc(var(--spacing-pad)-12vw)] mt-2.5">
          <div className="js-pick" data-pick="bun" />
        </div>
      </div>
      <p className="absolute bottom-[34px] left-pad z-[3] flex items-center gap-3 font-mono text-[11px] tracking-[.16em] uppercase opacity-70 stack:hidden">
        <span>Scroll</span>
        <i className="hint-line block h-[34px] w-[2px] bg-current" />
      </p>
    </section>
  );
}
