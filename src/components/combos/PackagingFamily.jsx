const PACKS = [
  { id: 'box', title: 'Burger box', text: 'Hinged lid, printed inside. Point at it to open.' },
  { id: 'fries', title: 'Fries carton', text: 'A bite out of the front, so the first fry is easy.' },
  { id: 'cup', title: 'Cup and lid', text: 'Paper cup, moulded fibre lid, paper straw.' },
  {
    id: 'boat',
    title: 'Side boat',
    vegHtml: 'Holds rings, cheese bites and one dip.',
    text: 'Holds rings, nuggets and one dip.',
  },
  { id: 'bag', title: 'Takeaway bag', text: 'Room for four trays’ worth of hungry.' },
];

/** The packaging family. */
export default function PackagingFamily() {
  return (
    <section
      data-block="combos.family"
      className="relative overflow-clip bg-paper px-pad pt-[clamp(90px,14vh,150px)] pb-[120px] max-sm:pt-14 max-sm:pb-12 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Boxed
      </span>
      <div className="relative z-[3]">
        <p data-edit="combos.4" data-split="line" className="eyebrow">
          The packaging
        </p>
        <h2 data-edit="combos.5" data-split="head" className="t-sec">
          One{' '}
          <span className="whitespace-nowrap">
            family<span className="dot">.</span>
          </span>
        </h2>
        <p data-edit="combos.6" data-split="body" className="lede text-ink/80">
          Matte card, one print. The stripes are the layers of a burger: bun, cheese, greens.
        </p>
        <ul className="pack-row mt-10 grid grid-cols-5 gap-4 max-lg:grid-cols-3">
          {PACKS.map((pack) => (
            <li key={pack.id} data-pack={pack.id} className="group">
              <canvas
                className="block aspect-[.86] w-full cursor-grab touch-pan-y"
                role="img"
                aria-label={`${pack.title} in 3D`}
              />
              <h3 className="mt-2 font-display text-[clamp(28px,2.4vw,38px)] leading-none uppercase">{pack.title}</h3>
              <p className="mt-1.5 font-sans text-[15px] leading-[1.4] text-ink/70" data-veg-html={pack.vegHtml}>
                {pack.text}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
