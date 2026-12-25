/** The counter runs before React is there (HeadScripts.jsx), hence suppressHydrationWarning.
    First-load screen: pure CSS animation, visible before any script runs. The counter starts in HeadScripts, core/first-load.js finishes it. */
export default function Loader() {
  return (
    <div id="loader" className="fixed inset-0 z-[90] grid place-items-center bg-paper text-ink" aria-hidden="true">
      <div className="loader-inner flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-[3px]">
          <i
            className="load-layer block h-[22px] w-[66px] rounded-t-[34px] rounded-b-[4px] bg-bun"
            style={{ '--i': '.48s' }}
          />
          <i className="load-layer block h-[6px] w-[72px] rounded-[3px] bg-[#6aa33a]" style={{ '--i': '.36s' }} />
          <i className="load-layer block h-[6px] w-[74px] -mb-1 rounded-[3px] bg-mustard" style={{ '--i': '.24s' }} />
          <i className="load-layer block h-[12px] w-[70px] rounded-[6px] bg-[#5a2e1a]" style={{ '--i': '.12s' }} />
          <i
            className="load-layer block h-[14px] w-[64px] rounded-b-[8px] rounded-t-[3px] bg-bun"
            style={{ '--i': '.0s' }}
          />
        </div>
        <span className="font-logo text-[clamp(40px,6.4vw,88px)] leading-none text-ketchup">BUNBITE</span>
      </div>
      <div className="loader-foot absolute inset-x-pad bottom-8 flex items-end justify-between font-mono text-xs tracking-[.14em] uppercase">
        <span>Built in layers</span>
        <span>
          Loading{' '}
          <span className="js-load-num" suppressHydrationWarning>
            000
          </span>
          %
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-ink/10">
        <i className="js-load-bar block h-full w-full origin-left scale-x-0 bg-ketchup" suppressHydrationWarning />
      </div>
    </div>
  );
}
