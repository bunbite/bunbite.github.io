/** The page transition: two panels wipe up over the old page, then away from the new one (engine/core/transitions.js). */
export default function Curtain() {
  return (
    <div id="curtain" className="pointer-events-none fixed inset-0 z-[80]" aria-hidden="true">
      <div className="curtain-a absolute inset-0 bg-ketchup [clip-path:inset(100%_0_0_0)]" />
      <div className="curtain-b absolute inset-0 grid place-items-center bg-ink text-paper [clip-path:inset(100%_0_0_0)]">
        <span className="curtain-word font-display text-[clamp(64px,12vw,200px)] leading-none uppercase">BUNBITE</span>
      </div>
    </div>
  );
}
