import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { priceOf } from '@/data/lookup';

const BOXES = [
  { id: 'fries-s', size: 's', name: 'Small', kcal: '230 kcal', text: 'One layer of hungry' },
  { id: 'fries-m', size: 'm', name: 'Medium', kcal: '340 kcal', text: 'Two layers. Sharing is optional' },
  { id: 'fries-l', size: 'l', name: 'Large', kcal: '470 kcal', text: 'Three layers. Bring a friend' },
];

/** Fries in three sizes, live 3D (engine/three/counter.js). */
export default function FriesCounter() {
  return (
    <section
      id="fries"
      data-block="menu.fries"
      className="relative overflow-clip bg-paper px-pad pt-[clamp(90px,14vh,150px)] pb-[100px] max-sm:pt-16 max-sm:pb-14 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110]" aria-hidden="true">
        Fries
      </span>
      <div className="relative z-[3] grid grid-cols-[minmax(300px,1fr)_2fr] items-end gap-10 max-lg:grid-cols-1">
        <div className="self-center">
          <DietMark diet="veg" className="mb-4 size-[24px] shrink-0" />
          <p data-edit="menu.23" data-split="line" className="eyebrow">
            Hand-cut · salted hot
          </p>
          <h2 data-edit="menu.24" data-split="head" className="t-sec t-two">
            <span className="whitespace-nowrap">Fries,</span>
            <br />
            <span className="whitespace-nowrap">
              three ways<span className="dot">.</span>
            </span>
          </h2>
          <p data-edit="menu.25" data-split="body" className="lede opacity-85">
            One stripe is small, two is medium, three is large. The layers on the box count for you.
          </p>
        </div>
        <div className="flex flex-col">
          <ul className="grid grid-cols-3 gap-4 max-sm:-mx-2 max-sm:gap-1">
            {BOXES.map((box) => (
              <li
                key={box.id}
                data-fries={box.size}
                data-item="fries"
                data-var={box.size}
                className="group flex flex-col items-center text-center"
              >
                <canvas
                  className="block aspect-[.92] w-full cursor-grab touch-pan-y"
                  role="img"
                  aria-label={`${box.name} fries in 3D`}
                />
                <h3 className="font-display text-[clamp(38px,4vw,64px)] leading-[.9] uppercase">{box.name}</h3>
                <p className="mt-1.5 min-h-[3em] max-w-[220px] font-sans text-[15px] leading-[1.4] text-ink/75 max-sm:min-h-[4.3em] max-sm:text-[13px]">
                  {box.text}
                  <br />
                  <span className="font-mono text-[11px] tracking-[.06em] uppercase">{box.kcal}</span>
                </p>
                <div className="mt-3 flex items-center gap-3 max-sm:flex-col max-sm:gap-2">
                  <span data-price={box.id} className="font-display text-[34px] leading-none">
                    {priceOf(box.id)}
                  </span>
                  <button type="button" data-order={box.id} className="btn-red h-10 gap-1.5 pr-3 pl-4 text-[13px]">
                    Add
                    <Icon name="add" />
                  </button>
                </div>
                <span className="js-tag-spot" />
              </li>
            ))}
          </ul>
          <button type="button" data-open="fries" className="more-link mt-5">
            Details & allergens
          </button>
        </div>
      </div>
    </section>
  );
}
