import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { priceOf } from '@/data/lookup';

const FLAVOURS = [
  { id: 'cola', checked: 'true', label: 'Cola', style: { background: '#c8231b' } },
  { id: 'lime', checked: 'false', label: 'Fresh lime', style: { background: '#1f4a33' } },
  { id: 'orange', checked: 'false', label: 'Orange', style: { background: '#f2b32a' } },
];

const CUPS = [
  { id: 'cola-s', size: 's', name: 'Small', amount: '300 ml' },
  { id: 'cola-m', size: 'm', name: 'Medium', amount: '450 ml' },
  { id: 'cola-l', size: 'l', name: 'Large', amount: '600 ml' },
];

/** Three drinks, three sizes, live 3D. */
export default function DrinksCounter() {
  return (
    <section
      id="drinks"
      data-block="menu.drinks"
      className="group/drinks relative overflow-clip bg-mustard px-pad pt-[clamp(90px,14vh,150px)] pb-[100px] max-sm:pt-16 max-sm:pb-14 text-ink"
      data-bg="#f2b32a"
      data-theme="light"
    >
      <span className="ghost-word [--gc:currentColor]" aria-hidden="true">
        Sip
      </span>
      <div className="relative z-[3] grid grid-cols-[minmax(300px,1fr)_2fr] items-end gap-10 max-lg:grid-cols-1">
        <div className="self-center">
          <DietMark diet="veg" className="mb-4 size-[24px] shrink-0" />
          <p data-edit="menu.26" data-split="line" className="eyebrow">
            Paper cup · fibre lid · paper straw
          </p>
          <h2 data-edit="menu.27" data-split="head" className="t-sec t-two">
            <span className="whitespace-nowrap">Cold and</span>
            <br />
            <span className="whitespace-nowrap">
              loud<span>.</span>
            </span>
          </h2>
          <p data-split="body" className="lede opacity-85">
            Pick a flavour, then a size. Now pouring: <b className="js-flavour font-semibold">Cola</b>.
          </p>
          <div data-reveal="" role="radiogroup" aria-label="Flavour" className="flex flex-wrap gap-2">
            {FLAVOURS.map((flavour) => (
              <button
                key={flavour.id}
                type="button"
                role="radio"
                data-flavour={flavour.id}
                aria-checked={flavour.checked}
                className="inline-flex h-11 items-center gap-2.5 rounded-full border-2 border-current/35 pr-4 pl-2 font-sans text-[14px] font-semibold tracking-[.03em] uppercase transition-colors duration-300 hover:border-current aria-checked:border-ink aria-checked:bg-ink aria-checked:text-paper"
              >
                <i className="block size-6 rounded-full border-2 border-paper" style={flavour.style} />
                {flavour.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col">
          <ul className="grid grid-cols-3 gap-4 max-sm:-mx-2 max-sm:gap-1">
            {CUPS.map((cup) => (
              <li
                key={cup.id}
                data-cup={cup.size}
                data-item="cola"
                data-var={cup.size}
                className="group flex flex-col items-center text-center"
              >
                <canvas
                  className="block aspect-[.72] w-full max-w-[360px] cursor-grab touch-pan-y"
                  role="img"
                  aria-label={`${cup.name} drink in 3D`}
                />
                <h3 className="font-display text-[clamp(38px,4vw,64px)] leading-[.9] uppercase">{cup.name}</h3>
                <p className="mt-1.5 font-mono text-[12px] tracking-[.06em] uppercase opacity-75">{cup.amount}</p>
                <div className="mt-3 flex items-center gap-3 max-sm:flex-col max-sm:gap-2">
                  <span data-price={cup.id} className="font-display text-[34px] leading-none">
                    {priceOf(cup.id)}
                  </span>
                  <button
                    type="button"
                    data-order={cup.id}
                    className="btn-ink h-10 px-4 text-[13px] in-data-[theme=dark]:bg-paper in-data-[theme=dark]:text-ink"
                  >
                    Add
                    <Icon name="add" />
                  </button>
                </div>
                <span className="js-tag-spot" />
              </li>
            ))}
          </ul>
          <button type="button" data-open="cola" className="more-link mt-5">
            Details & allergens
          </button>
        </div>
      </div>
    </section>
  );
}
