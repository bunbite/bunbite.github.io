/** Layer counter, top right. Homepage only. */
export default function Counter() {
  return (
    <div
      className="counter fixed top-[92px] right-pad z-[4] text-right text-(--ui-fg) transition-colors duration-500 max-[360px]:hidden stack:top-[78px]"
      aria-hidden="true"
    >
      <div className="h-[1em] overflow-hidden font-display text-[clamp(40px,4vw,64px)] leading-none">
        <span className="js-count-word block">01</span>
      </div>
      <div className="js-count-label mt-1 font-mono text-[11px] tracking-[.16em] uppercase opacity-70 short:hidden">
        Brioche base
      </div>
    </div>
  );
}
