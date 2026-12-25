import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { descOf, nameOf, priceOf } from '@/data/lookup';

const SIDES = [
  { id: 'nuggets', diet: 'nonveg', onlyFor: 'nonveg', dietName: 'Non-Veg', amount: '6 pcs · 288 kcal' },
  { id: 'popcorn', diet: 'nonveg', onlyFor: 'nonveg', dietName: 'Non-Veg', amount: '14 pcs · 336 kcal' },
  { id: 'strips', diet: 'nonveg', onlyFor: 'nonveg', dietName: 'Non-Veg', amount: '4 pcs · 472 kcal' },
  { id: 'onion', diet: 'veg', dietName: 'Veg', amount: '6 pcs · 372 kcal' },
  { id: 'moz', diet: 'veg', dietName: 'Veg', amount: '6 pcs · 510 kcal' },
  { id: 'jalapeno', diet: 'veg', dietName: 'Veg', amount: '6 pcs · 348 kcal' },
];

const SIZES = [
  { size: 's', label: 'S', checked: 'false' },
  { size: 'm', label: 'M', checked: 'true' },
  { size: 'l', label: 'L', checked: 'false' },
];

/** Six sides in three sizes, live 3D. */
export default function SidesCounter() {
  return (
    <section
      id="sides"
      data-block="menu.sides"
      className="relative overflow-clip bg-char px-pad pt-[clamp(90px,14vh,150px)] pb-[120px] text-paper"
      data-bg="#151110"
      data-theme="dark"
    >
      <span className="ghost-word [--gc:#f4ecdd]" aria-hidden="true">
        Sides
      </span>
      <div className="relative z-[3]">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p data-edit="menu.29" data-split="line" className="eyebrow">
              Crunch, on the side
            </p>
            <h2 data-edit="menu.30" data-split="head" className="t-sec">
              <span className="whitespace-nowrap">Good on</span>{' '}
              <span className="whitespace-nowrap">
                the side<span className="text-mustard">.</span>
              </span>
            </h2>
            <p
              data-edit="menu.31"
              data-split="body"
              className="lede opacity-85"
              data-veg-html="Three veg ways to share, or not. Every size comes with its dip."
            >
              Six ways to share, or not. Every size comes with its dip.
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
          {SIDES.map((side) => (
            <li
              key={side.id}
              data-for-diet={side.onlyFor}
              data-side={side.id}
              data-item={side.id}
              data-diet={side.diet}
              className="group relative flex flex-col overflow-hidden rounded-[28px] border-2 border-paper/14 bg-[#211a17]"
            >
              <span className="absolute top-4 left-4 z-[2] inline-flex items-center gap-2 rounded-full bg-paper py-1 pr-3 pl-1.5 font-sans text-[13px] font-semibold tracking-[.04em] text-ink uppercase">
                <DietMark diet={side.diet} className="size-[18px] shrink-0" />
                {side.dietName}
              </span>
              <canvas
                className="block aspect-[1.32] w-full cursor-grab touch-pan-y"
                role="img"
                aria-label={`${nameOf(side.id)} in 3D`}
              />
              <div className="flex flex-1 flex-col px-5 pb-5">
                <h3 data-name={side.id} className="font-display text-[clamp(32px,2.7vw,44px)] leading-[.92] uppercase">
                  {nameOf(side.id)}
                </h3>
                <p data-desc={side.id} className="mt-1.5 mb-4 font-sans text-[15px] leading-[1.4] text-paper/75">
                  {descOf(side.id)}
                </p>
                <div className="mt-auto">
                  <div
                    role="radiogroup"
                    aria-label={`${nameOf(side.id)}: size`}
                    className="flex rounded-full bg-current/10 p-1 text-paper"
                  >
                    {SIZES.map((option) => (
                      <button
                        key={option.size}
                        type="button"
                        role="radio"
                        data-size={option.size}
                        aria-checked={option.checked}
                        className="h-9 flex-1 rounded-full px-3.5 font-sans text-[14px] font-semibold whitespace-nowrap uppercase transition-colors duration-300 hover:bg-current/10 aria-checked:bg-paper aria-checked:text-ink"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <span
                        data-price={`${side.id}-m`}
                        className="js-price block font-display text-[36px] leading-none"
                      >
                        {priceOf(`${side.id}-m`)}
                      </span>
                      <span className="js-meta mt-1 block font-mono text-[11px] tracking-[.05em] uppercase opacity-65">
                        {side.amount}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-order={`${side.id}-m`}
                      className="btn h-11 bg-mustard px-5 text-[13px] text-ink hover:bg-paper"
                    >
                      Add
                      <Icon name="add" />
                    </button>
                  </div>
                </div>
                <span className="js-tag-spot" />
                <button type="button" data-open={side.id} className="more-link">
                  Details & allergens
                </button>
              </div>
            </li>
          ))}
        </ul>
        {/* seasonings, sauces and dips: from the catalogue (src/engine/shop/shelf.js) */}
        <div data-shelf="sides" data-dark="1" />
      </div>
    </section>
  );
}
