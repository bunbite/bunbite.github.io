/** 2 · Sauce */
export default function SauceSection() {
  return (
    <section
      id="sauce"
      className="sec relative flex min-h-svh items-center overflow-hidden px-pad pt-[120px] pb-[110px] stack:items-end stack:pt-0 stack:pb-[104px] short:pt-20 short:pb-[70px] items-start justify-center bg-ketchup pt-[16vh] text-paper stack:justify-start stack:pt-0"
      data-bg="#c8231b"
      data-theme="dark"
    >
      <span className="ghost-word [--gc:#f4ecdd]" aria-hidden="true">
        Sauce
      </span>
      <svg
        className="chalk pointer-events-none absolute inset-0 z-[1] size-full stack:opacity-60"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g fill="none" stroke="rgba(244,236,221,.7)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path
            className="draw"
            d="M1180 260c0-14 8-22 18-22h20c10 0 18 8 18 22v18c18 8 30 26 30 48v170c0 22-16 36-38 36h-40c-22 0-38-14-38-36V326c0-22 12-40 30-48z"
          />{' '}
          <path className="draw" d="M1196 238v-26l12-18 12 18v26" />
          <path className="draw" d="M1160 360h90M1160 440h90" />{' '}
          <path className="draw" d="M210 640c-40-60 10-130 80-120 70 10 90 90 40 120-40 24-80-10-60-40" />
          <path className="draw" d="M262 600l8 18-20 4" />{' '}
          <path className="draw" d="M150 300c10-70 90-110 170-110s160 40 170 110z" />
          <path className="draw" d="M150 300h340M170 316h300c-6 22-30 34-60 34H230c-30 0-54-12-60-34z" />{' '}
          <path className="draw" d="M210 240l6 4M260 220l6 3M330 214l6 2M390 228l6 4M440 258l5 4" />{' '}
          <path
            className="draw"
            d="M1050 700c30-10 70-10 100 0-6 30-10 56-30 60-18 4-24-18-26-40-6 18-10 36-26 32-14-4-18-30-18-52z"
          />
        </g>{' '}
        <g
          className="chalk-labels"
          fill="rgba(244,236,221,.85)"
          fontFamily="Space Mono, monospace"
          fontSize="13"
          letterSpacing="2"
        >
          <text className="js-chalk-bun" x="150" y="380">
            TOASTED BRIOCHE BASE
          </text>
          <text className="js-chalk-sauce" x="1140" y="590">
            SMOKE SAUCE · 30 ML
          </text>
        </g>
      </svg>
      <div className="relative z-[3] mx-auto max-w-[760px] text-center stack:mx-0 stack:max-w-[560px] stack:text-left">
        <p data-edit="home.4" data-split="line" className="eyebrow">
          Layer 02 · The spread
        </p>
        <h2 data-edit="home.5" data-split="head" className="t-sec">
          Sauced to{' '}
          <span className="whitespace-nowrap">
            start<span className="text-mustard">.</span>
          </span>
        </h2>
        <p data-edit="home.6" data-split="body" className="lede mx-auto text-paper stack:mx-0">
          Our house smoke sauce — charred tomato, pickle brine, smoked paprika — goes on first, so every bite starts
          bold.
        </p>
        <div data-reveal="" className="picks-inline mb-4 hidden stack:flex short:hidden">
          <div className="js-pick" data-pick="sauce" />
        </div>
      </div>
      {/* sits under the chalk "SMOKE SAUCE" label (placed by src/engine/shop/picks.js, the drawing scales with the screen) */}
      <div data-reveal="" className="js-chalk-pick absolute top-[68vh] right-pad z-[3] stack:hidden short:hidden">
        <div className="js-pick" data-pick="sauce" />
      </div>
    </section>
  );
}
