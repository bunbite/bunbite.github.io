import Link from '@/components/ui/Link';
import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { descOf, nameOf, priceOf } from '@/data/lookup';
import { asset } from '@/lib/asset';

const BURGERS = [
  { id: 'classic', no: '01', diet: 'nonveg', onlyFor: 'nonveg', tag: 'Non-Veg · Bestseller' },
  { id: 'double', no: '02', diet: 'nonveg', onlyFor: 'nonveg', tag: 'Non-Veg · Big appetite' },
  { id: 'fire', no: '03', diet: 'nonveg', onlyFor: 'nonveg', tag: 'Non-Veg · Hot' },
  { id: 'little', no: '04', diet: 'nonveg', onlyFor: 'nonveg', tag: 'Non-Veg · Kids' },
  { id: 'garden', no: '05', diet: 'veg', tag: 'Veg · Fresh' },
  { id: 'paneer', no: '06', diet: 'veg', tag: 'Veg · Charred' },
  { id: 'aloo', no: '07', diet: 'veg', tag: 'Veg · Street style' },
  { id: 'forest', no: '08', diet: 'veg', tag: 'Veg · Earthy' },
];

/** Every burger, one row each. Customize opens exactly that burger. */
export default function BurgerRows() {
  return (
    <section
      id="burgers"
      data-block="menu.burgers"
      className="relative bg-paper px-pad pt-6 pb-[120px] max-sm:pt-2 max-sm:pb-14 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <ul className="border-b-2 border-ink/15">
        {BURGERS.map((burger) => (
          <li
            key={burger.id}
            data-for-diet={burger.onlyFor}
            data-item={burger.id}
            className="menu-row group grid grid-cols-[72px_1fr_auto] items-center gap-x-8 border-t-2 border-ink/15 py-8 max-md:grid-cols-[1fr_auto] max-md:gap-x-4 max-md:py-6"
          >
            <img
              src={asset(`img/food/p-${burger.id}.webp`)}
              alt=""
              width="420"
              height="420"
              loading="lazy"
              decoding="async"
              className="row-pic"
            />
            <span className="font-display text-[44px] leading-none text-ketchup max-md:hidden" data-split="line">
              {burger.no}
            </span>
            <div>
              <p className="mb-2.5 flex items-center gap-2.5 font-mono text-[11px] tracking-[.16em] text-ink/70 uppercase">
                <DietMark diet={burger.diet} className="size-[18px] shrink-0" />
                <span className="js-row-tag" data-split="line">
                  {burger.tag}
                </span>
              </p>
              <h2
                data-name={burger.id}
                data-split="head"
                className="font-display text-[clamp(44px,6vw,96px)] leading-[.9] uppercase transition-[transform,color] duration-700 ease-expo group-hover:translate-x-3 group-hover:text-ketchup"
              >
                {nameOf(burger.id)}
              </h2>
              <p
                data-desc={burger.id}
                data-split="body"
                className="mt-2 max-w-[560px] font-sans text-[clamp(15px,1.1vw,17px)] leading-[1.5] text-ink/75"
              >
                {descOf(burger.id)}
              </p>
              <span className="js-tag-spot" />
            </div>
            <div data-reveal="" className="flex flex-col items-end gap-3">
              <span data-price={burger.id} className="font-display text-[clamp(36px,3.4vw,54px)] leading-none">
                {priceOf(burger.id)}
              </span>
              <Link
                href={`/customize?burger=${burger.id}`}
                data-customize={burger.id}
                className="btn-mag btn-red h-10 px-5 text-[13px]"
                aria-label={`Customize ${nameOf(burger.id)}`}
              >
                Customize
                <Icon name="arrow_forward" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
