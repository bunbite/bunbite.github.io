import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const EMBERS = [
  {
    style: { left: '52%', '--d': '6s', '--delay': '0s', '--x': '30px' },
    className: 'ember absolute bottom-0 block size-[4px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '60%', '--d': '7s', '--delay': '1.2s', '--x': '-20px' },
    className: 'ember absolute bottom-0 block size-[3px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '66%', '--d': '5.5s', '--delay': '2.1s', '--x': '40px' },
    className: 'ember absolute bottom-0 block size-[5px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '71%', '--d': '6.5s', '--delay': '0.6s', '--x': '-30px' },
    className: 'ember absolute bottom-0 block size-[3px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '77%', '--d': '7.5s', '--delay': '3s', '--x': '20px' },
    className: 'ember absolute bottom-0 block size-[4px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '83%', '--d': '6s', '--delay': '1.8s', '--x': '-10px' },
    className: 'ember absolute bottom-0 block size-[3px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '58%', '--d': '8s', '--delay': '4s', '--x': '25px' },
    className: 'ember absolute bottom-0 block size-[2px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '74%', '--d': '7s', '--delay': '2.7s', '--x': '-35px' },
    className: 'ember absolute bottom-0 block size-[2px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '88%', '--d': '5.8s', '--delay': '0.9s', '--x': '15px' },
    className: 'ember absolute bottom-0 block size-[3px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
  {
    style: { left: '63%', '--d': '6.8s', '--delay': '3.5s', '--x': '-15px' },
    className: 'ember absolute bottom-0 block size-[2px] rounded-full bg-[#ff8a2a] shadow-[0_0_12px_#ff6a00]',
  },
];

/** 3 · Patty and cheese */
export default function SearSection() {
  return (
    <section
      id="sear"
      className="sec relative flex min-h-svh items-center overflow-hidden px-pad pt-[120px] pb-[110px] stack:items-end stack:pt-0 stack:pb-[104px] short:pt-20 short:pb-[70px] bg-char text-paper"
      data-bg="#151110"
      data-theme="dark"
    >
      <span className="ghost-word [--gc:#f4ecdd]" aria-hidden="true">
        Fire
      </span>
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(60%_55%_at_70%_62%,rgba(255,106,0,.28),transparent_70%)] stack:bg-[radial-gradient(80%_40%_at_50%_30%,rgba(255,106,0,.28),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 z-[1] stack:hidden" aria-hidden="true">
        {EMBERS.map((ember, i) => (
          <i key={i} className={ember.className} style={ember.style} />
        ))}
      </div>
      <div className="relative z-[3] max-w-[min(560px,44vw)] max-lg:max-w-[48vw] stack:max-w-[560px]">
        <p data-edit="home.7" data-split="line" className="eyebrow text-mustard">
          Layer 03 · The sear
        </p>
        <h2 data-edit="home.8" data-split="head" className="t-sec">
          Seared
          <br />
          with{' '}
          <span className="whitespace-nowrap">
            fire<span className="text-mustard">.</span>
          </span>
        </h2>
        <p
          data-edit="home.9"
          data-split="body"
          className="lede text-paper/80"
          data-veg-html="Halloumi, paneer or crispy aloo, seared on a 260°C plancha for a golden crust. Add cheese and it melts right over the edge."
        >
          180 g of 28-day dry-aged chuck, smashed on a 260°C plancha for a deep crust — then aged cheddar melted right
          over the edge.
        </p>
        <div data-reveal="" className="picks-inline mb-4 hidden stack:flex short:hidden">
          <div className="js-pick grow" data-pick="main" />
          <div className="js-pick grow" data-pick="cheese" />
        </div>
        <div data-reveal="">
          <Link href="/menu" data-order="classic" className="pill btn bg-mustard text-ink hover:bg-paper">
            Order the Classic
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      <span
        className="sticker absolute top-[22vh] left-[50vw] z-[3] grid size-[104px] rotate-[-14deg] place-items-center rounded-full bg-mustard font-marker text-[30px] text-ink shadow-[0_10px_30px_rgba(0,0,0,.4)] max-lg:left-auto max-lg:right-[8vw] stack:hidden short:hidden"
        aria-hidden="true"
      >
        HOT!
      </span>
      <div
        data-tag="main"
        className="note absolute top-[30vh] right-[6vw] text-paper z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden"
      >
        <span className="row-span-2 font-display text-[34px] leading-none" data-split="line">
          180g
        </span>
        <span className="font-semibold tracking-[.04em] uppercase" data-split="line">
          Dry-aged chuck
        </span>
        <span className="font-mono text-[11px] tracking-[.08em] uppercase opacity-70" data-split="line">
          28 days
        </span>
        <div data-reveal="" className="absolute top-full right-[calc(var(--spacing-pad)-6vw)] mt-2.5">
          <div className="js-pick" data-pick="main" />
        </div>
      </div>
      <div
        data-tag="cheese"
        className="note absolute right-[9vw] bottom-[23vh] text-paper z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden"
      >
        <span className="row-span-2 font-display text-[34px] leading-none" data-split="line">
          12mo
        </span>
        <span className="font-semibold tracking-[.04em] uppercase" data-split="line">
          Aged cheddar
        </span>
        <span className="font-mono text-[11px] tracking-[.08em] uppercase opacity-70" data-split="line">
          Melted to drape
        </span>
        <div data-reveal="" className="absolute top-full right-[calc(var(--spacing-pad)-9vw)] mt-2.5">
          <div className="js-pick" data-pick="cheese" />
        </div>
      </div>
    </section>
  );
}
