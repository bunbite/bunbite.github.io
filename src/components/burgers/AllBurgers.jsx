import Link from '@/components/ui/Link';
import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { nameOf, priceOf } from '@/data/lookup';

const GROUPS = [
  {
    diet: 'nonveg',
    title: 'Non-Veg',
    mark: 'brown triangle',
    color: 'bg-ketchup',
    burgers: [
      { id: 'classic', text: 'Dry-aged beef, aged cheddar, smoke sauce and the crisp stuff.' },
      { id: 'double', text: 'Two lacy smashed patties, double cheddar, pickles, onion.' },
      { id: 'fire', text: 'Charcoal bun, pepper jack, jalapeño, crispy shallots, chipotle.' },
      { id: 'little', text: 'Smashed patty, cheddar, smoke sauce. Small bun, small hands.' },
    ],
  },
  {
    diet: 'veg',
    title: 'Veg',
    mark: 'green dot',
    color: 'bg-pickle',
    burgers: [
      { id: 'garden', text: 'Grilled halloumi, roast pepper, rocket, tomato, basil aioli.' },
      { id: 'paneer', text: 'Tandoori paneer, roast pepper, jalapeño, garlic cream, seeded bun.' },
      { id: 'aloo', text: 'Crispy aloo patty, cheddar, chipotle, cold crisp salad.' },
      { id: 'forest', text: 'Halloumi, browned mushrooms, pepper jack, rocket, pretzel bun.' },
    ],
  },
];

/** All eight burgers as cards, a row for each side. */
export default function AllBurgers() {
  return (
    <section
      id="all"
      data-block="burgers.all"
      className="relative bg-paper px-pad pt-[clamp(80px,12vh,130px)] pb-[120px] max-sm:pt-14 max-sm:pb-14 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <div className="relative z-[3]">
        <p data-edit="burgers.4" data-split="line" className="eyebrow" data-veg-html="Four burgers, all veg">
          Every burger, both sides
        </p>
        <p
          data-edit="burgers.5"
          data-split="head"
          className="t-sec"
          data-veg-html={'All <span class="whitespace-nowrap">green<span class="dot">.</span></span>'}
        >
          Pick your{' '}
          <span className="whitespace-nowrap">
            side<span className="dot">.</span>
          </span>
        </p>
        {GROUPS.map(({ diet, title, mark, color, burgers }) => (
          <div
            key={diet}
            data-for-diet={diet === 'nonveg' ? 'nonveg' : undefined}
            className="mt-[clamp(48px,7vh,84px)] max-sm:mt-8"
          >
            <h2 className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 font-display text-[clamp(44px,5vw,84px)] leading-none uppercase">
              <DietMark diet={diet} className="size-[.62em] shrink-0" />
              <span data-split="head">{title}</span>
              <span className="font-mono text-[12px] tracking-[.14em] opacity-65">
                {burgers.length} burgers<span className="max-sm:hidden">{` · ${mark}`}</span>
              </span>
            </h2>
            <ul className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
              {burgers.map(({ id, text }) => (
                <BurgerCard key={id} id={id} diet={diet} title={title} color={color} text={text} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** One card with a live 3D burger (engine/three/burger-card.js draws on the canvas). */
function BurgerCard({ id, diet, title, color, text }) {
  return (
    <li
      data-burger-card={id}
      data-item={id}
      data-diet={diet}
      className={`group relative flex flex-col overflow-hidden rounded-[28px] ${color} text-paper`}
    >
      <span className="absolute top-4 left-4 z-[2] inline-flex items-center gap-2 rounded-full bg-paper py-1 pr-3 pl-1.5 font-sans text-[13px] font-semibold tracking-[.04em] text-ink uppercase">
        <DietMark diet={diet} className="size-[18px] shrink-0" />
        {title}
      </span>
      <canvas
        className="block aspect-[1.12] w-full cursor-grab touch-pan-y"
        role="img"
        aria-label={`${nameOf(id)} in 3D`}
      />
      <div className="flex flex-1 flex-col px-5 pb-5">
        <h3 data-name={id} className="font-display text-[clamp(34px,2.7vw,46px)] leading-[.9] uppercase">
          {nameOf(id)}
        </h3>
        <p className="mt-2 mb-5 font-sans text-[15px] leading-[1.42] text-paper">{text}</p>
        <span className="js-tag-spot" />
        <div className="mt-auto flex items-center justify-between gap-3">
          <span data-price={id} className="font-display text-[34px] leading-none">
            {priceOf(id)}
          </span>
          <Link
            href={`/customize?burger=${id}`}
            data-customize={id}
            className="btn-mag btn h-11 bg-paper px-5 text-[13px] text-ink hover:bg-ink hover:text-paper"
            aria-label={`Customize ${nameOf(id)}`}
          >
            Customize
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
    </li>
  );
}
