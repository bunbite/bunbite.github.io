const STEPS = [
  {
    no: '01',
    titleKey: 'play.6',
    textKey: 'play.7',
    title: 'Play for 30 seconds',
    vegHtml:
      'Slide the BUNBITE box to catch the coins: gold, big gold and the rare ruby. Burnt aloo patties cost you three points.',
    text: 'Slide the BUNBITE box to catch the coins — gold, big gold and the rare ruby. Burnt patties cost you three points.',
  },
  {
    no: '02',
    titleKey: 'play.8',
    textKey: 'play.9',
    title: 'Open the box',
    text: 'When time is up the box seals, shakes — and your code rises out of it: 5% for playing, up to 20% off for 30 points or more.',
  },
  {
    no: '03',
    titleKey: 'play.10',
    textKey: 'play.11',
    title: 'Use it next time',
    text: 'Enter the code at checkout on your next order. It stays valid for 7 days.',
  },
];

/** Three steps. */
export default function HowItWorks() {
  return (
    <section
      data-block="play.how"
      className="relative bg-paper px-pad py-[clamp(90px,14vh,150px)] max-sm:py-16 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <p data-edit="play.4" data-split="line" className="eyebrow">
        How it works
      </p>
      <h2 data-edit="play.5" data-split="head" className="t-sec max-w-[12ch]">
        Play now,{' '}
        <span className="whitespace-nowrap">
          save later<span className="dot">.</span>
        </span>
      </h2>
      <ol className="mt-14 grid grid-cols-3 gap-8 max-md:grid-cols-1 max-sm:mt-8 max-sm:gap-6">
        {STEPS.map((step) => (
          <li key={step.no} className="border-t-2 border-ink/15 pt-6">
            <span className="font-display text-[64px] leading-none text-ketchup" data-split="line">
              {step.no}
            </span>
            <h3
              data-edit={step.titleKey}
              data-split="head"
              className="mt-3 font-display text-[clamp(34px,3vw,48px)] leading-[.9] uppercase"
            >
              {step.title}
            </h3>
            <p
              data-edit={step.textKey}
              data-split="body"
              className="mt-3 max-w-[34ch] font-sans text-[16px] leading-[1.5] text-ink/75"
              data-veg-html={step.vegHtml}
            >
              {step.text}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
