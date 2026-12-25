import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** 6 · Built to bite: text on top, burger and plate at the bottom */
export default function BiteSection() {
  return (
    <section
      id="bite"
      className="sec relative flex min-h-svh flex-col items-center overflow-hidden bg-paper px-pad pt-[max(14vh,110px)] pb-[110px] text-center text-ink stack:pt-[96px] short:pt-[70px]"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <div className="relative z-[3] flex max-w-[860px] flex-col items-center">
        <p data-edit="home.16" data-split="line" className="eyebrow">
          Layer 06 · The bite
        </p>
        <h2 data-edit="home.17" data-split="head" className="t-sec">
          Built to{' '}
          <span className="whitespace-nowrap">
            bite<span className="dot">.</span>
          </span>
        </h2>
        <p data-split="body" className="js-bite-lede lede mx-auto text-ink/80">
          Eight layers. One bite. The BUNBITE Classic, made to order for pickup or delivery.
        </p>
        <div data-reveal="" className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/menu" data-order="classic" className="js-bite-order pill btn-red">
            <span className="js-bite-label">Order the Classic</span>
            <Icon name="arrow_forward" />
          </Link>
          <Link href="/customize" className="pill btn-line">
            Customize it
          </Link>
          <span className="js-bite-price font-display text-[48px] leading-none stack:text-[40px]">$11.99</span>
        </div>
      </div>
      {/* touch screens: a hint next to the burger */}
      <span
        className="tap-hint wiggle pointer-events-none absolute right-[6vw] bottom-[24vh] z-[3] hidden size-[96px] place-items-center rounded-full bg-mustard text-center font-marker text-[17px] leading-[.95] text-ink shadow-[0_10px_24px_-8px_rgba(0,0,0,.45)] pointer-coarse:grid"
        aria-hidden="true"
      >
        {' '}
        Tap the <br /> burger!{' '}
      </span>
      <ul className="absolute bottom-[96px] left-pad z-[3] flex list-none gap-8 text-left max-xl:hidden">
        <li className="flex flex-col">
          <b className="js-bite-layers font-display text-[56px] leading-none font-normal" data-split="line">
            8
          </b>
          <span className="font-mono text-[11px] tracking-[.12em] uppercase opacity-70" data-split="line">
            layers
          </span>
        </li>
        <li className="flex flex-col">
          <b className="js-bite-kcal font-display text-[56px] leading-none font-normal" data-split="line">
            620
          </b>
          <span className="font-mono text-[11px] tracking-[.12em] uppercase opacity-70" data-split="line">
            kcal
          </span>
        </li>
        <li className="flex flex-col">
          <b className="font-display text-[56px] leading-none font-normal" data-split="line">
            12
          </b>
          <span className="font-mono text-[11px] tracking-[.12em] uppercase opacity-70" data-split="line">
            min, made to order
          </span>
        </li>
      </ul>
    </section>
  );
}
