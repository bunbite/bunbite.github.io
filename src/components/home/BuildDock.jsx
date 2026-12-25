import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** Your build: up to three changes, then "More customizations". */
export default function BuildDock() {
  return (
    <div
      className="js-dock pointer-events-none fixed right-pad bottom-[22px] z-[15] flex max-w-[calc(50vw-90px)] items-center justify-end gap-2 stack:inset-x-0 stack:bottom-[52px] stack:mx-auto stack:w-max stack:max-w-none"
      aria-label="Your build"
    >
      <ul className="js-dock-chips flex items-center gap-1.5 stack:hidden short:hidden" aria-live="polite" />
      <span
        className="js-reset-say pointer-events-none absolute right-0 bottom-[calc(100%+10px)] rounded-full bg-ink px-4 py-2 font-sans text-[13px] whitespace-nowrap text-paper opacity-0 stack:right-1/2 stack:translate-x-1/2"
        role="status"
      />
      <button
        type="button"
        className="js-reset-build group pointer-events-auto hidden h-10 shrink-0 items-center gap-2 rounded-full bg-paper px-3.5 font-sans text-[13px] font-semibold tracking-[.06em] whitespace-nowrap text-ink uppercase shadow-[0_10px_26px_-12px_rgba(0,0,0,.55),0_0_0_1.5px_rgba(20,17,16,.12)] transition-colors duration-300 hover:bg-ketchup hover:text-paper stack:h-11 max-xl:px-3"
        aria-label="Reset customization: back to the original Classic"
      >
        <Icon name="restart_alt" className="size-[21px] js-reset-icon" />
        <span>Reset</span>
      </button>
      <Link
        href="/customize"
        className="js-dock-cta pointer-events-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-4 font-sans text-[13px] font-semibold tracking-[.06em] whitespace-nowrap text-paper uppercase shadow-[0_10px_26px_-10px_rgba(0,0,0,.6),0_0_0_1.5px_rgba(244,236,221,.22)] transition-colors duration-300 hover:bg-mustard hover:text-ink"
      >
        <span
          className="js-dock-n grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-[11px] text-ink"
          hidden
        />
        <span className="js-dock-label">Customize</span>
        <Icon name="arrow_forward" />
      </Link>
    </div>
  );
}
