import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const STEPS = [
  { icon: 'check', label: 'Order confirmed' },
  { icon: 'skillet', label: 'Preparing your order' },
  { icon: 'two_wheeler', label: 'Out for delivery' },
  { icon: 'home', label: 'Delivered' },
];

/** The 3D town with the route, and the order beside it (engine/pages/track.js). */
export default function TrackingStage() {
  return (
    <section
      className="track-hero relative min-h-svh overflow-hidden bg-mustard text-ink stack:flex stack:flex-col stack:pb-10"
      data-bg="#f2b32a"
      data-theme="light"
    >
      <div
        className="halftone pointer-events-none absolute inset-0 z-0 text-ink opacity-[.07] [mask-image:radial-gradient(70%_60%_at_35%_55%,#000,transparent)]"
        aria-hidden="true"
      />
      <span
        className="ghost-word [--gc:#141110] right-auto left-[-1vw] stack:top-auto stack:bottom-[-4vw]"
        aria-hidden="true"
      >
        Track
      </span>
      {/* 3D town: the shared canvas draws into this box */}
      <div
        className="js-map absolute top-[60px] bottom-0 left-0 right-[calc(min(440px,36vw)+var(--spacing-pad))] z-[3] cursor-grab touch-pan-y active:cursor-grabbing stack:relative stack:inset-auto stack:mt-[64px] stack:h-[min(58svh,560px)] stack:w-full"
        role="img"
        aria-label="3D map of the delivery route from BUNBITE to your door"
      >
        <div className="js-label-shop pointer-events-none absolute top-0 left-0 rounded-full bg-ink px-3 py-1.5 font-mono text-[11px] tracking-[.12em] whitespace-nowrap text-paper uppercase shadow-[0_6px_16px_-6px_rgba(0,0,0,.5)]">
          BUNBITE kitchen
        </div>
        <div className="js-label-home pointer-events-none absolute top-0 left-0 rounded-full bg-paper px-3 py-1.5 font-mono text-[11px] tracking-[.12em] whitespace-nowrap text-ink uppercase shadow-[0_6px_16px_-6px_rgba(0,0,0,.4)]">
          You · Home
        </div>
        <p className="pointer-events-none absolute bottom-6 left-pad font-mono text-[11px] tracking-[.16em] uppercase opacity-60 pointer-coarse:hidden stack:hidden">
          Drag to look around
        </p>
      </div>
      <div
        className="track-panel absolute top-[clamp(84px,12vh,120px)] right-pad bottom-[clamp(16px,3vh,32px)] z-[4] flex w-[min(440px,36vw)] flex-col overflow-y-auto overscroll-contain rounded-[28px] bg-paper p-[clamp(20px,2.2vw,30px)] shadow-[0_30px_70px_-30px_rgba(20,17,16,.55)] stack:relative stack:inset-auto stack:mx-pad stack:-mt-6 stack:w-auto stack:overflow-visible"
        data-lenis-prevent=""
      >
        <div className="js-track-missing hidden flex-col gap-4 py-4">
          {' '}
          <p className="eyebrow mb-0">Order tracking</p>{' '}
          <h1 className="js-missing-title font-display text-[clamp(52px,4.6vw,84px)] leading-[.86] uppercase">
            Order not{' '}
            <span className="whitespace-nowrap">
              found<span className="dot">.</span>
            </span>
          </h1>{' '}
          <p className="js-missing-text font-sans text-[16px] leading-snug text-ink/75">
            We couldn’t find that order on this device. Pick one from your orders to track it.
          </p>{' '}
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/orders" className="btn-ink h-11 px-5 text-[13px]">
              My orders
            </Link>
            <Link href="/menu" className="btn-red h-11 px-5 text-[13px]">
              Browse the menu
              <Icon name="arrow_forward" />
            </Link>
          </div>{' '}
        </div>
        <div className="js-track-body contents">
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-[.14em] whitespace-nowrap uppercase max-[360px]:text-[9.5px] max-[360px]:tracking-[.08em]">
            <span data-split="line">
              <span className="js-kind">Delivery</span> · <span className="js-order-id">BB-0000</span>
            </span>
            <span className="js-demo inline-flex items-center gap-2 rounded-full bg-ink/[.07] px-3 py-1">
              <i className="live-dot block size-2 rounded-full bg-ketchup" />
              Live demo
            </span>
          </div>
          <div className="js-title-wrap mt-4">
            <h1
              data-split="head"
              className="js-title font-display text-[clamp(52px,min(4.6vw,8.4vh),88px)] leading-[.86] uppercase"
            >
              Order{' '}
              <span className="whitespace-nowrap">
                confirmed<span className="dot">.</span>
              </span>
            </h1>
          </div>
          <p data-split="body" className="js-note mt-2 font-sans text-[16px] leading-snug text-ink/75">
            We got it — the kitchen has your ticket.
          </p>
          <div
            data-reveal=""
            className="js-eta-row mt-4 flex items-end justify-between gap-4 border-t-2 border-ink/10 pt-3"
          >
            <div className="flex items-end gap-2">
              <span className="js-eta font-display text-[clamp(60px,min(5.6vw,9vh),92px)] leading-[.78] tabular-nums">
                24
              </span>
              <span className="js-eta-unit mb-1 font-sans text-[15px] font-semibold tracking-[.06em] uppercase">
                min
              </span>
            </div>
            <div className="text-right font-mono text-[11px] tracking-[.12em] uppercase">
              <span className="js-eta-label block opacity-60">Estimated arrival</span>
              <span className="js-eta-time mt-1 block text-[13px] font-bold">—</span>
            </div>
          </div>
          <div data-reveal="" className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink/10">
            <i className="js-bar block h-full origin-left scale-x-0 rounded-full bg-ketchup transition-transform duration-500 ease-linear" />
          </div>
          <ol
            data-reveal=""
            className="relative mt-4 before:absolute before:top-5 before:bottom-5 before:left-[16px] before:w-[2px] before:bg-ink/12"
          >
            {STEPS.map((step) => (
              <li
                key={step.icon}
                className="js-step group relative grid grid-cols-[34px_1fr_auto] items-center gap-3 py-[clamp(3px,.6vh,8px)]"
                data-state="todo"
              >
                <span className="relative z-[1] grid size-[34px] place-items-center rounded-full border-2 border-ink/25 bg-paper text-ink/40 transition-colors duration-500 group-data-[state=active]:border-ketchup group-data-[state=active]:text-ketchup group-data-[state=done]:border-ketchup group-data-[state=done]:bg-ketchup group-data-[state=done]:text-paper">
                  <Icon name={step.icon} className="size-[22px] js-step-icon" />
                  <i className="absolute inset-[-6px] hidden rounded-full border-2 border-ketchup/50 group-data-[state=active]:block pulse-ring" />
                </span>
                <span className="js-step-label font-sans text-[15px] font-semibold tracking-[.04em] uppercase text-ink/45 transition-colors duration-500 group-data-[state=active]:text-ink group-data-[state=done]:text-ink">
                  {step.label}
                </span>
                <span className="js-time font-mono text-[11px] tracking-[.08em] text-ink/55">—</span>
              </li>
            ))}
          </ol>
          <div
            data-reveal=""
            className="mt-3 grid gap-2.5 border-t-2 border-ink/10 pt-3 font-sans text-[14px] leading-snug"
          >
            <div className="js-from-row flex gap-3">
              <Icon name="location_on-fill" className="size-6 shrink-0 text-ketchup" />
              <div>
                <span className="block font-mono text-[10.5px] tracking-[.14em] uppercase opacity-60">From</span>
                <span className="js-from">—</span>
              </div>
            </div>
            <div className="flex gap-3">
              <Icon name="location_on-fill" className="size-6 shrink-0 text-ink" />
              <div>
                <span className="block font-mono text-[10.5px] tracking-[.14em] uppercase opacity-60">
                  <span className="js-to-label">Home</span>
                </span>
                <span className="js-to">—</span>
              </div>
            </div>
          </div>
          <div className="js-reward mt-3 empty:hidden" />
          <div data-reveal="" className="js-rider-row mt-3 flex items-center gap-3 rounded-2xl bg-ink/[.05] p-2.5">
            <span className="js-rider-initial grid size-11 shrink-0 place-items-center rounded-full bg-ketchup font-display text-[24px] text-paper">
              A
            </span>
            <div className="min-w-0 flex-1">
              <span className="js-rider block font-sans text-[16px] font-semibold uppercase">Arjun</span>
              <span className="js-vehicle block font-mono text-[11px] tracking-[.06em] opacity-70">—</span>
            </div>
            <a
              href="tel:+12125550143"
              className="js-call grid size-11 place-items-center rounded-full bg-ink text-paper transition-colors hover:bg-ketchup"
              aria-label="Call your rider"
            >
              <Icon name="call-fill" className="size-6" />
            </a>
          </div>
          <div className="js-tip-box mt-2 rounded-2xl border-2 border-ink/10 px-4 py-3" hidden />
          <div data-reveal="" className="mt-3 border-t-2 border-ink/10 pt-3">
            <ul className="js-items grid gap-1 font-sans text-[14px]" />
            <p className="mt-2 flex justify-between font-mono text-[11px] tracking-[.08em] uppercase">
              <span className="opacity-70">
                Total · <span className="js-distance">—</span>
              </span>
              <b className="js-total text-[13px]">—</b>
            </p>
            <details className="fold mt-1">
              <summary>The bill</summary>
              <div className="js-bill pt-3" />
            </details>
          </div>
          <div data-reveal="" className="mt-4 flex flex-wrap gap-3">
            <Link href="/orders" className="btn-ink h-11 px-5 text-[13px]">
              My orders
            </Link>
            <button className="js-reorder btn-red h-11 px-5 text-[13px]">
              Order again
              <Icon name="arrow_forward" />
            </button>
            <button className="js-replay h-11 px-2 font-sans text-[13px] font-semibold tracking-[.06em] uppercase underline decoration-2 underline-offset-4 hover:text-ketchup">
              Replay demo
            </button>
          </div>
        </div>
        <p className="js-live sr-only" aria-live="polite" />
      </div>
    </section>
  );
}
