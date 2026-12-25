const TOYS = [
  {
    id: 'zing',
    pressed: 'true',
    name: 'Zing',
    kind: 'Fantasy creature',
    button: 'In your box',
    text: 'Hatched from a jalapeño. Mostly polite.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-mustard text-ink',
  },
  {
    id: 'buggy',
    pressed: 'false',
    name: 'Bun Buggy',
    kind: 'Mini car',
    button: 'Put it in the box',
    text: 'Tomato wheels, lettuce suspension. Goes zoom.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-pickle text-paper',
  },
  {
    id: 'fizz',
    pressed: 'false',
    name: 'Fizz',
    kind: 'Fantasy creature',
    button: 'Put it in the box',
    text: 'A soda octopus. Wears a lid so the bubbles stay in.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-ketchup text-paper',
  },
  {
    id: 'sir',
    pressed: 'false',
    name: 'Sir Stacks',
    kind: 'Action figure',
    button: 'Put it in the box',
    text: 'Knight of the Round Bun. Cheese shield, olive lance.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-pickle text-paper',
  },
  {
    id: 'snail',
    pressed: 'false',
    name: 'Wedge',
    kind: 'Fantasy creature',
    button: 'Put it in the box',
    text: 'A snail who moved into a wheel of cheese.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-ketchup text-paper',
  },
  {
    id: 'seed',
    pressed: 'false',
    name: 'Mystery Seed',
    kind: 'Surprise toy',
    button: 'Put it in the box',
    text: 'Pop the capsule. Somebody is inside.',
    className: 'group flex flex-col overflow-hidden rounded-[28px] bg-ink text-paper',
  },
];

/** Six 3D toys. */
export default function ToyCrew() {
  return (
    <section
      id="toys"
      data-block="kids.toys"
      className="relative overflow-clip bg-paper px-pad pt-[clamp(90px,14vh,150px)] pb-[120px] max-sm:pt-14 max-sm:pb-12 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Crew
      </span>
      <div className="relative z-[3]">
        <p data-edit="kids.4" data-split="line" className="eyebrow">
          Six to collect
        </p>
        <h2 data-edit="kids.5" data-split="head" className="t-sec">
          The{' '}
          <span className="whitespace-nowrap">
            crew<span className="dot">.</span>
          </span>
        </h2>
        <p data-edit="kids.6" data-split="body" className="lede text-ink/80">
          Three creatures, one knight, one very fast bun and one secret. Drag to turn them, tap to make them jump.
        </p>
        <ul className="crew-grid mt-10 grid grid-cols-3 gap-4 max-lg:grid-cols-2">
          {TOYS.map((toy) => (
            <li key={toy.id} data-toy-card={toy.id} className={toy.className}>
              <span className="px-5 pt-5 font-mono text-[11px] tracking-[.12em] uppercase">{toy.kind}</span>
              <canvas
                className="block aspect-[1.25] w-full cursor-grab touch-pan-y"
                role="img"
                aria-label={`${toy.name}, a toy, in 3D`}
              />
              <div className="flex flex-1 flex-col px-5 pb-5">
                <h3 className="font-display text-[clamp(38px,3.2vw,54px)] leading-[.9] uppercase">{toy.name}</h3>
                <p className="mt-1.5 mb-4 font-sans text-[16px] leading-[1.4]">{toy.text}</p>
                <button
                  type="button"
                  data-put={toy.id}
                  aria-pressed={toy.pressed}
                  className="btn-mag btn mt-auto h-11 self-start bg-paper px-5 text-[13px] text-ink hover:bg-ink hover:text-paper aria-pressed:bg-paper/25 aria-pressed:text-current"
                >
                  <span>{toy.button}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
