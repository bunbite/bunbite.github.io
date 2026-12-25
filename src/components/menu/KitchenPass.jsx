import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const TICKET = [
  { no: '01', name: 'Brioche heel' },
  { no: '02', name: 'Smoke sauce' },
  { no: '03', name: 'Dry-aged chuck' },
  { no: '04', name: 'Cheddar' },
  { no: '05', name: 'Butterhead' },
  { no: '06', name: 'Tomato' },
  { no: '07', name: 'Red onion' },
  { no: '08', name: 'Brioche crown' },
];

/** The kitchen pass: every burger is built live in 3D and ticked off on its order ticket (engine/three/build-show.js). */
export default function KitchenPass() {
  return (
    <section
      data-block="menu.pass"
      className="js-pass relative flex min-h-[max(92svh,660px)] flex-col items-start justify-center overflow-clip bg-mustard px-pad py-[120px] text-ink stack:min-h-0 stack:pt-[84px] stack:pb-[72px]"
      data-bg="#f2b32a"
      data-theme="light"
    >
      <div className="halftone pointer-events-none absolute inset-0 text-ink opacity-[.08]" aria-hidden="true" />
      <div className="relative z-[3] max-w-[34vw] stack:max-w-none">
        <p data-edit="menu.20" data-split="line" className="eyebrow">
          See how it's built
        </p>
        <h2 data-edit="menu.21" data-split="head" className="t-sec text-[clamp(64px,8.6vw,172px)]">
          Layer by
          <br />
          <span className="whitespace-nowrap">
            layer<span className="dot">.</span>
          </span>
        </h2>
        <p data-edit="menu.22" data-split="body" className="lede max-w-[330px] text-ink/80">
          Every ticket is built from the bottom up, one ingredient at a time. This is yours, going up on the pass.
        </p>
        <div data-reveal="" className="mt-8 stack:mt-5">
          <Link href="/" className="pill btn-ink">
            Watch the build
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      <button
        type="button"
        className="js-pass-stage absolute top-0 bottom-0 left-[36vw] right-[calc(var(--spacing-pad)+clamp(236px,20vw,320px))] z-[3] block stack:relative stack:inset-auto stack:mt-2 stack:h-[clamp(300px,46svh,520px)] stack:w-full"
        aria-label="The burger being built in 3D. Tap it to make it hop."
      />
      <div className="js-ticket absolute top-1/2 right-pad z-[3] w-[clamp(236px,20vw,320px)] -translate-y-1/2 stack:relative stack:top-auto stack:right-auto stack:mx-auto stack:w-[min(100%,360px)] stack:translate-y-0">
        <div className="js-ticket-paper relative rotate-[1.6deg] drop-shadow-[0_26px_34px_rgba(70,40,0,.32)]">
          <span
            className="absolute -top-3 left-1/2 z-[2] block h-6 w-16 -translate-x-1/2 -rotate-3 rounded-[2px] bg-ketchup/85"
            aria-hidden="true"
          />
          <div className="zigzag bg-receipt px-5 pt-7 pb-8 font-mono text-[12px] leading-none tracking-[.04em] uppercase">
            <p className="flex justify-between border-b-2 border-dashed border-ink/25 pb-3 text-[11px]">
              <span>
                Order <span className="js-no">01</span> of 04
              </span>
              <span>Table 12</span>
            </p>
            <h3 className="js-name mt-3.5 mb-2 font-display text-[clamp(32px,2.7vw,42px)] leading-[.9] tracking-normal">
              BUNBITE Classic
            </h3>
            <ol className="js-lines min-h-[252px]" aria-label="Layers, bottom to top">
              {TICKET.map((line) => (
                <li key={line.no} className="js-line flex items-center gap-2.5 py-[5px]" data-on="true">
                  <span className="w-5 opacity-60">{line.no}</span>
                  <span className="flex-1 truncate">{line.name}</span>
                  <span className="js-check grid size-[18px] place-items-center rounded-[4px] border-2 border-ink/70">
                    <Icon name="check" className="js-tick size-[17px] text-ketchup" />
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-2 flex items-end justify-between border-t-2 border-dashed border-ink/25 pt-3">
              <span className="js-kc text-[11px] opacity-65">620 kcal</span>
              <span className="js-pr font-display text-[36px] leading-[.8] tracking-normal">$11.99</span>
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Link
                href="/customize?burger=classic"
                className="js-make btn-red h-11 flex-1 justify-center px-4 font-sans text-[14px]"
              >
                Customize
                <Icon name="arrow_forward" />
              </Link>
              <button
                type="button"
                className="js-prev grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/25 transition-colors hover:bg-ink hover:text-paper"
                aria-label="Build the previous burger"
              >
                <Icon name="chevron_left" className="size-[20px]" />
              </button>
              <button
                type="button"
                className="js-next grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/25 transition-colors hover:bg-ink hover:text-paper"
                aria-label="Build the next burger"
              >
                <Icon name="chevron_right" className="size-[20px]" />
              </button>
            </div>
          </div>
          <span
            className="js-stamp pointer-events-none invisible absolute top-[34%] right-1 grid size-[92px] -rotate-12 place-items-center rounded-full border-[3px] border-ketchup font-marker text-[25px] leading-none text-ketchup uppercase opacity-0 outline-2 outline-offset-[-9px] outline-ketchup/60"
            aria-hidden="true"
          >
            Ready!
          </span>
        </div>
      </div>
    </section>
  );
}
