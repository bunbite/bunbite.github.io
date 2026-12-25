import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** 5 · Top bun */
export default function StackSection() {
  return (
    <section
      id="stack"
      className="sec relative flex min-h-svh items-center overflow-hidden px-pad pt-[120px] pb-[110px] stack:items-end stack:pt-0 stack:pb-[104px] short:pt-20 short:pb-[70px] bg-mustard text-ink"
      data-bg="#f2b32a"
      data-theme="light"
    >
      <div
        className="halftone pointer-events-none absolute inset-0 z-0 text-ink opacity-[.09] [mask-image:radial-gradient(70%_70%_at_75%_50%,#000,transparent)]"
        aria-hidden="true"
      />
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Crown
      </span>
      <div className="relative z-[3] max-w-[min(560px,44vw)] max-lg:max-w-[48vw] stack:max-w-[560px]">
        <p data-edit="home.13" data-split="line" className="eyebrow">
          Layer 05 · The crown
        </p>
        <h2 data-edit="home.14" data-split="head" className="t-sec">
          Stacked
          <br />
          to{' '}
          <span className="whitespace-nowrap">
            finish<span className="dot">.</span>
          </span>
        </h2>
        <p data-edit="home.15" data-split="body" className="lede text-ink/80">
          A golden sesame crown, brushed with butter and toasted face-down — the lid that holds it all together.
        </p>
        <div data-reveal="" className="picks-inline mb-4 hidden stack:flex short:hidden">
          <div className="js-pick" data-pick="bun" />
        </div>
        <div data-reveal="">
          <Link href="/menu" data-order="classic" className="pill btn-ink">
            Order now
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      <div
        data-tag="crown"
        className="note absolute top-[28vh] right-[7vw] text-ink z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden"
      >
        <span className="row-span-2 font-display text-[34px] leading-none" data-split="line">
          08
        </span>
        <span className="font-semibold tracking-[.04em] uppercase" data-split="line">
          Sesame crown
        </span>
        <span className="font-mono text-[11px] tracking-[.08em] uppercase opacity-70" data-split="line">
          Butter-glazed brioche
        </span>
        <div data-reveal="" className="absolute top-full right-[calc(var(--spacing-pad)-7vw)] mt-2.5">
          <div className="js-pick" data-pick="bun" />
        </div>
      </div>
    </section>
  );
}
