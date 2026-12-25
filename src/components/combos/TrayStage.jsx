import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';
import { nameOf } from '@/data/lookup';

const TRAYS = [
  { id: 'combo-classic', diet: 'nonveg', checked: 'true', onlyFor: 'nonveg', price: '$20.99' },
  { id: 'combo-garden', diet: 'veg', checked: 'false', price: '$19.99' },
  { id: 'combo-fire', diet: 'nonveg', checked: 'false', onlyFor: 'nonveg', price: '$23.99' },
  { id: 'combo-bombay', diet: 'veg', checked: 'false', price: '$18.99' },
];

const INSIDE = [
  { diet: 'nonveg', amount: '620 kcal', name: 'BUNBITE Classic' },
  { diet: 'veg', amount: 'Medium', name: 'Hand-cut fries' },
  { diet: 'veg', amount: 'Medium', name: 'Cola' },
  { diet: 'nonveg', amount: '4 pcs', name: 'Chicken nuggets' },
  { diet: 'veg', amount: '1 cup', name: 'Honey mustard dip' },
];

const DRINKS = [
  { id: 'cola', checked: 'true', label: 'Cola', style: { background: '#c8231b' } },
  { id: 'lime', checked: 'false', label: 'Lime', style: { background: '#1f4a33' } },
  { id: 'orange', checked: 'false', label: 'Orange', style: { background: '#f2b32a' } },
];

/** Stack Trays: a whole meal packed into one box (engine/pages/combos.js). */
export default function TrayStage() {
  return (
    <section
      className="js-combo relative min-h-svh overflow-clip bg-mustard text-ink stack:flex short:flex stack:flex-col short:flex-col stack:pt-[74px] short:pt-[74px]"
      data-bg="#f2b32a"
      data-theme="light"
      aria-label="Stack Trays"
    >
      <span
        className="ghost-word [--gc:currentColor] right-auto left-[22vw] bottom-[-2vw] text-[24vw] stack:top-[8vh] short:top-[8vh] stack:left-[-2vw] short:left-[-2vw]"
        aria-hidden="true"
      >
        Combo
      </span>
      <div className="js-hero-text absolute top-1/2 left-pad z-[3] w-[min(25vw,380px)] -translate-y-[46%] stack:static short:static stack:w-auto short:w-auto stack:translate-y-0 short:translate-y-0 stack:px-pad short:px-pad">
        <p data-edit="combos.1" data-split="line" className="eyebrow stack:mb-1 short:mb-1">
          Stack trays · everything in one box
        </p>
        <h1
          data-edit="combos.2"
          data-split="head"
          className="font-display text-[clamp(64px,7.4vw,140px)] leading-[.84] uppercase stack:text-[clamp(48px,14vw,96px)] short:text-[clamp(48px,14vw,96px)]"
        >
          Make it
          <br className="stack:hidden short:hidden" /> a{' '}
          <span className="whitespace-nowrap">
            meal<span className="text-ketchup">.</span>
          </span>
        </h1>
        <p data-edit="combos.3" data-split="body" className="lede stack:hidden short:hidden">
          Burger, fries, drink and a side, each in its own place. Pick a tray and watch it being packed.
        </p>
        <div
          data-reveal=""
          role="radiogroup"
          aria-label="Choose a tray"
          className="grid gap-2 stack:-mx-pad short:-mx-pad stack:mt-4 short:mt-4 stack:flex short:flex stack:overflow-x-auto short:overflow-x-auto stack:px-pad short:px-pad stack:pb-1 short:pb-1 stack:[scrollbar-width:none] short:[scrollbar-width:none]"
        >
          {TRAYS.map((tray) => (
            <button
              key={tray.id}
              type="button"
              role="radio"
              data-for-diet={tray.onlyFor}
              data-combo={tray.id}
              aria-checked={tray.checked}
              className="group flex w-full items-center gap-3 rounded-2xl border-2 border-current/25 px-4 py-2.5 text-left transition-colors duration-300 hover:border-current aria-checked:border-ink aria-checked:bg-ink aria-checked:text-paper in-data-[theme=dark]:aria-checked:border-paper in-data-[theme=dark]:aria-checked:bg-paper in-data-[theme=dark]:aria-checked:text-ink stack:w-[210px] short:w-[210px] stack:shrink-0 short:shrink-0 stack:px-3 short:px-3"
            >
              <DietMark diet={tray.diet} className="size-[18px] shrink-0" />
              <span className="flex-1 font-display text-[clamp(24px,1.9vw,30px)] leading-none uppercase stack:text-[23px] short:text-[23px]">
                {nameOf(tray.id)}
              </span>
              <span className="font-sans text-[15px] font-semibold">{tray.price}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        className="js-stage absolute top-[84px] right-[calc(var(--spacing-pad)+clamp(290px,24vw,360px))] bottom-6 left-[calc(var(--spacing-pad)+min(25vw,380px))] z-[3] cursor-grab touch-pan-y stack:relative short:relative stack:inset-auto short:inset-auto stack:h-[clamp(260px,42svh,520px)] short:h-[clamp(260px,42svh,520px)] stack:w-full short:w-full"
        role="group"
        aria-label="The tray in 3D. Drag to turn it, tap to pack it again."
      >
        <div className="js-tags pointer-events-none absolute inset-0 z-[2]" aria-hidden="true" />
        <button
          type="button"
          className="js-open btn absolute bottom-3 left-1/2 z-[3] h-11 -translate-x-1/2 border-2 border-current/50 px-5 text-[13px] whitespace-nowrap hover:border-ink hover:bg-ink hover:text-paper aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper in-data-[theme=dark]:hover:border-paper in-data-[theme=dark]:hover:bg-paper in-data-[theme=dark]:hover:text-ink in-data-[theme=dark]:aria-pressed:border-paper in-data-[theme=dark]:aria-pressed:bg-paper in-data-[theme=dark]:aria-pressed:text-ink"
          aria-pressed="false"
        >
          <Icon name="package_2" className="size-[22px]" />
          <span>Unpack it</span>
        </button>
      </div>
      <div className="js-ticket absolute top-1/2 right-pad z-[3] w-[clamp(290px,24vw,360px)] -translate-y-[47%] rounded-[28px] bg-paper p-6 text-ink shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)] stack:static short:static stack:mx-pad short:mx-pad stack:mb-10 short:mb-10 stack:w-auto short:w-auto stack:translate-y-0 short:translate-y-0">
        <h2 className="js-combo-name flex items-center gap-3 font-display text-[clamp(36px,3vw,48px)] leading-none uppercase">
          <DietMark diet="nonveg" className="size-[22px] shrink-0" />
          <span>Classic Tray</span>
        </h2>
        <p className="js-combo-line mt-2 min-h-[2.9em] font-sans text-[15px] leading-[1.45] text-ink/75">
          The one that started it all, with everything it asks for.
        </p>
        <ul className="js-inside mt-2 border-t-2 border-ink/15">
          {INSIDE.map((part) => (
            <li key={part.name} className="flex items-center gap-3 border-b border-ink/10 py-[9px]">
              <DietMark diet={part.diet} className="size-[16px] shrink-0" />
              <span className="min-w-0 flex-1 truncate font-sans text-[16px] font-medium">{part.name}</span>
              <span className="shrink-0 font-mono text-[11px] tracking-[.06em] uppercase opacity-65">
                {part.amount}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 mb-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-65">Drink</p>
        <div role="radiogroup" aria-label="Drink" className="flex gap-2">
          {DRINKS.map((drink) => (
            <button
              key={drink.id}
              type="button"
              role="radio"
              data-drink={drink.id}
              aria-checked={drink.checked}
              aria-label={drink.label}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-ink/12 font-sans text-[13px] font-semibold uppercase transition-colors duration-300 hover:border-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-paper"
            >
              <i className="block size-4 rounded-full" style={drink.style} />
              {drink.label}
            </button>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-4">
          <div>
            <span className="js-price font-display text-[50px] leading-[.85]">$20.99</span>
            <span className="mt-1.5 flex gap-1.5 font-mono text-[10.5px] tracking-tight whitespace-nowrap uppercase">
              <s className="js-was opacity-60">$24.96</s>
              <span className="js-save text-ketchup">Save $3.97</span>
            </span>
          </div>
          <button
            type="button"
            data-order="combo-classic"
            className="js-add btn-red h-14 px-5 text-[15px] whitespace-nowrap max-xl:h-12 max-xl:px-4 max-xl:text-[13px]"
          >
            Add to bag
            <Icon name="arrow_forward" />
          </button>
        </div>
      </div>
    </section>
  );
}
