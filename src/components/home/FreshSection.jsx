import Link from '@/components/ui/Link';

const NOTES = [
  {
    number: '03',
    tag: 'veg0',
    detail: 'Hand-torn',
    name: 'Butterhead',
    picksClass: 'absolute top-full right-[calc(var(--spacing-pad)-5vw)] mt-2.5',
    className:
      'note absolute top-[27vh] right-[5vw] text-paper z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden',
  },
  {
    number: '5mm',
    tag: 'veg1',
    detail: 'Sea salt',
    name: 'Vine tomato',
    picksClass: 'absolute top-full right-[calc(var(--spacing-pad)-7vw)] mt-2.5',
    className:
      'note absolute top-[49.5vh] right-[7vw] text-paper z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden',
  },
  {
    number: 'Raw',
    tag: 'veg2',
    detail: 'Shaved thin',
    name: 'Red onion',
    picksClass: 'absolute top-full right-[calc(var(--spacing-pad)-10vw)] mt-2.5',
    className:
      'note absolute right-[10vw] bottom-[23vh] text-paper z-[3] grid grid-cols-[auto_auto] items-baseline gap-x-3 gap-y-0.5 pl-24 font-sans text-[13px] max-lg:pl-16 max-lg:[--lw:54px] stack:hidden short:hidden',
  },
];

/** 4 · Fresh */
export default function FreshSection() {
  return (
    <section
      id="fresh"
      className="sec relative flex min-h-svh items-center overflow-hidden px-pad pt-[120px] pb-[110px] stack:items-end stack:pt-0 stack:pb-[104px] short:pt-20 short:pb-[70px] bg-pickle text-paper"
      data-bg="#1f4a33"
      data-theme="dark"
    >
      <span className="ghost-word [--gc:#f4ecdd]" aria-hidden="true">
        Fresh
      </span>
      <div className="relative z-[3] max-w-[min(560px,44vw)] max-lg:max-w-[48vw] stack:max-w-[560px]">
        <p data-edit="home.10" data-split="line" className="eyebrow text-mustard">
          Layer 04 · Crisp & cold
        </p>
        <h2 data-edit="home.11" data-split="head" className="t-sec">
          Fresh by
          <br />
          <span className="whitespace-nowrap">
            design<span className="text-mustard">.</span>
          </span>
        </h2>
        <p
          data-edit="home.12"
          data-split="body"
          className="lede text-paper/80"
          data-veg-html="Wild rocket, roast red pepper and vine tomato, sliced to order and stacked cold against the heat."
        >
          Butterhead lettuce, vine tomato and red onion — sliced to order and stacked cold against the heat.
        </p>
        <div data-reveal="" className="picks-inline mb-4 hidden stack:flex short:hidden w-full">
          <div className="js-pick" data-pick="vegall" />
        </div>
        <div data-reveal="">
          <Link href="/menu" className="pill btn border-2 border-paper/70 text-paper hover:bg-paper hover:text-pickle">
            Read the story
          </Link>
        </div>
      </div>
      {NOTES.map((note) => (
        <div key={note.number} data-tag={note.tag} className={note.className}>
          <span className="row-span-2 font-display text-[34px] leading-none" data-split="line">
            {note.number}
          </span>
          <span className="font-semibold tracking-[.04em] uppercase" data-split="line">
            {note.name}
          </span>
          <span className="font-mono text-[11px] tracking-[.08em] uppercase opacity-70" data-split="line">
            {note.detail}
          </span>
          <div data-reveal="" className={note.picksClass}>
            <div className="js-pick" data-pick={note.tag} />
          </div>
        </div>
      ))}
    </section>
  );
}
