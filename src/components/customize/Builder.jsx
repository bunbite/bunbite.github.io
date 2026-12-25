import Icon from '@/components/ui/Icon';
import { asset } from '@/lib/asset';

const LAYERS = [
  { no: '07', go: 'veg', take: 'onion', name: 'Red onion', layer: 'veg:onion', takeOff: 'Take off Red onion' },
  { no: '06', go: 'veg', take: 'tomato', name: 'Tomato', layer: 'veg:tomato', takeOff: 'Take off Vine tomato' },
  {
    no: '05',
    go: 'veg',
    take: 'lettuce',
    name: 'Butterhead',
    layer: 'veg:lettuce',
    takeOff: 'Take off Butterhead lettuce',
  },
  {
    no: '04',
    go: 'main',
    take: 'cheddar',
    name: 'Cheddar',
    layer: 'cheese0:cheddar:beef',
    takeOff: 'Take off Aged cheddar',
  },
];

const TABS = [
  { tabIndex: '0', cat: 'bun', selected: 'true', label: 'Bun', icon: 'bakery_dining' },
  { tabIndex: '-1', cat: 'veg', selected: 'false', label: 'Veggies', icon: 'nutrition' },
  { tabIndex: '-1', cat: 'sauce', selected: 'false', label: 'Sauce', icon: 'water_drop' },
  { tabIndex: '-1', cat: 'main', selected: 'false', label: 'Protein', icon: 'kebab_dining' },
  { tabIndex: '-1', cat: 'extra', selected: 'false', label: 'Extras', icon: 'add_circle' },
];

const BUNS = [
  {
    id: 'brioche',
    icon: 'check',
    pressed: 'true',
    price: 'Included',
    name: 'Brioche',
    label: 'Sesame brioche, Included',
  },
  {
    id: 'charcoal',
    icon: 'add',
    pressed: 'false',
    price: '+$0.75',
    name: 'Charcoal',
    label: 'Charcoal brioche, +$0.75',
  },
  { id: 'pretzel', icon: 'add', pressed: 'false', price: '+$0.75', name: 'Pretzel', label: 'Pretzel bun, +$0.75' },
  {
    id: 'multigrain',
    icon: 'add',
    pressed: 'false',
    price: '+$0.50',
    name: 'Multigrain',
    label: 'Seeded multigrain, +$0.50',
  },
];

const SIZES = [
  { size: 'regular', checked: 'true', price: 'Included', name: 'Regular' },
  { tabIndex: '-1', size: 'large', checked: 'false', price: '+$2.50', name: 'Large' },
  { tabIndex: '-1', size: 'xl', checked: 'false', price: '+$4.50', name: 'Extra Large' },
];

/** Build your own burger in 3D (engine/pages/customize.js). */
export default function Builder() {
  return (
    <section
      className="js-builder relative h-svh min-h-[640px] overflow-clip bg-ketchup text-paper [--pw:clamp(340px,31vw,460px)] stack:flex stack:h-auto stack:min-h-svh stack:flex-col stack:pt-[68px] short:min-h-svh"
      data-bg="#c8231b"
      data-theme="dark"
      aria-label="Build your own burger"
    >
      <span
        className="js-ghost ghost-word [--gc:currentColor] right-auto left-[24vw] bottom-[-2vw] text-[24vw] stack:left-[-2vw] stack:top-[7vh] stack:text-[38vw]"
        aria-hidden="true"
      >
        Bun
      </span>
      {/* left: title, the stack as a list */}
      <div className="js-left absolute top-[clamp(88px,12vh,124px)] bottom-7 left-pad z-[3] flex w-[min(24vw,350px)] flex-col stack:static stack:mb-0 stack:w-auto stack:flex-row stack:items-center stack:justify-between stack:gap-4 stack:px-pad short:top-[64px] short:bottom-3">
        <div className="stack:min-w-0">
          <p className="js-from eyebrow stack:hidden short:hidden" data-split="line">
            This is the Classic
          </p>
          <h1
            data-edit="customize.2"
            data-split="head"
            className="font-display text-[clamp(60px,min(6.6vw,13vh),124px)] leading-[.84] uppercase stack:text-[clamp(30px,8.6vw,64px)] short:text-[34px]"
          >
            Make it{' '}
            <span className="whitespace-nowrap">
              yours<span className="text-mustard">.</span>
            </span>
          </h1>
        </div>
        <div data-reveal="" className="mt-6 flex min-h-0 flex-1 flex-col stack:hidden short:hidden">
          <p className="flex items-baseline justify-between border-b-2 border-paper/25 pb-2 font-mono text-[11px] tracking-[.14em] uppercase">
            <span>The stack</span>
            <span className="js-layers">8 layers</span>
          </p>
          <ol
            className="js-list min-h-0 flex-1 overflow-y-auto overscroll-contain py-1 sb-light"
            data-lenis-prevent=""
            aria-label="Layers, top to bottom"
          >
            <li
              className="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12"
              data-key="crown:brioche"
            >
              <span className="w-5 font-mono text-[10.5px]">08</span>
              <button
                type="button"
                className="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard"
                data-go="bun"
              >
                Brioche crown
              </button>
            </li>
            {LAYERS.map((row) => (
              <li
                key={row.no}
                className="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12"
                data-key={row.layer}
              >
                <span className="w-5 font-mono text-[10.5px]">{row.no}</span>
                <button
                  type="button"
                  className="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard"
                  data-go={row.go}
                >
                  {row.name}
                </button>
                <button
                  type="button"
                  className="js-take grid size-6 shrink-0 place-items-center rounded-full opacity-55 transition-[opacity,background-color] hover:bg-paper/20 hover:opacity-100"
                  data-take={row.take}
                  aria-label={row.takeOff}
                >
                  <Icon name="close" className="size-[13px]" />
                </button>
              </li>
            ))}
            <li
              className="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12"
              data-key="main0:beef"
            >
              <span className="w-5 font-mono text-[10.5px]">03</span>
              <button
                type="button"
                className="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard"
                data-go="main"
              >
                Dry-aged chuck
              </button>
            </li>
            <li
              className="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12"
              data-key="sauce:smoke"
            >
              <span className="w-5 font-mono text-[10.5px]">02</span>
              <button
                type="button"
                className="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard"
                data-go="sauce"
              >
                Smoke sauce
              </button>
              <button
                type="button"
                className="js-take grid size-6 shrink-0 place-items-center rounded-full opacity-55 transition-[opacity,background-color] hover:bg-paper/20 hover:opacity-100"
                data-take="smoke"
                aria-label="Take off House smoke sauce"
              >
                <Icon name="close" className="size-[13px]" />
              </button>
            </li>
            <li
              className="js-row group flex h-[clamp(26px,3.35vh,32px)] items-center gap-3 border-b border-paper/12"
              data-key="heel:brioche"
            >
              <span className="w-5 font-mono text-[10.5px]">01</span>
              <button
                type="button"
                className="js-go min-w-0 flex-1 truncate text-left font-sans text-[15px] font-medium hover:text-mustard"
                data-go="bun"
              >
                Brioche heel
              </button>
            </li>
          </ol>
          <div className="flex flex-wrap gap-x-5 gap-y-1 pt-3 font-sans text-[14px] font-medium">
            <button
              type="button"
              disabled
              className="js-reset underline decoration-2 underline-offset-4 transition-opacity hover:text-mustard disabled:pointer-events-none disabled:opacity-35"
            >
              Back to the original
            </button>
            <button type="button" className="js-over underline decoration-2 underline-offset-4 hover:text-mustard">
              Start over
            </button>
          </div>
        </div>
      </div>
      {/* behind the burger: a slow ring that names what is in it (under the 3D canvas) */}
      <div
        className="js-ring-box pointer-events-none absolute top-[72px] bottom-6 left-[calc(var(--spacing-pad)+min(24vw,350px))] right-[calc(var(--spacing-pad)+var(--pw))] z-[1] flex items-center justify-center pb-[54px] stack:inset-x-0 stack:top-[calc(68px+clamp(44px,12vw,80px))] stack:bottom-auto stack:h-[max(196px,31svh)] stack:pb-0 short:top-[56px] short:bottom-1 short:pb-0"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 520 520"
          className="aspect-square h-auto max-h-full w-[min(88%,560px)] overflow-visible stack:h-[94%] stack:w-auto short:h-[92%] short:w-auto"
        >
          <circle cx="260" cy="260" r="222" fill="#141110" fillOpacity=".12" />{' '}
          <circle cx="260" cy="260" r="222" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1.5" />{' '}
          <g className="js-ring">
            <g className="ring-turn" style={{ transformOrigin: '260px 260px' }}>
              <path id="ring-path" d="M260 24a236 236 0 1 1-.01 0" fill="none" />{' '}
              <g
                className="js-ring-words font-mono font-bold tracking-[.06em] stack:hidden short:hidden"
                fontSize="15"
                fill="currentColor"
                fillOpacity=".66"
              />
            </g>
          </g>
        </svg>
      </div>
      {/* middle: the burger (drag to spin) */}
      <div
        className="js-stage absolute top-[72px] bottom-6 left-[calc(var(--spacing-pad)+min(24vw,350px))] right-[calc(var(--spacing-pad)+var(--pw))] z-[3] cursor-grab touch-pan-y stack:relative stack:inset-auto stack:min-h-[max(196px,31svh)] stack:w-full stack:flex-1 short:top-[56px] short:bottom-1"
        role="group"
        aria-label="Your burger in 3D. Drag to turn it."
      >
        <div className="js-tags pointer-events-none absolute inset-0" aria-hidden="true" />
        {/* phones: the allergy warning stands on the stage, so the panel keeps its size */}
        <div className="js-warn-s absolute bottom-3 left-pad z-[4] hidden stack:block empty:hidden" />
        <p
          className="js-toast pointer-events-none absolute top-[4%] left-1/2 z-[4] flex w-max max-w-[92%] -translate-x-1/2 items-center gap-3 rounded-full bg-ink px-5 py-2.5 font-sans text-[14px] leading-tight text-paper opacity-0 shadow-[0_14px_34px_-12px_rgba(0,0,0,.6)]"
          role="status"
        />
        <div className="absolute bottom-[clamp(4px,2vh,20px)] left-1/2 flex -translate-x-1/2 gap-2 stack:right-pad stack:bottom-2 stack:left-auto stack:translate-x-0 stack:flex-col">
          <button
            type="button"
            className="js-explode btn h-11 border-2 border-paper/60 px-5 text-[13px] whitespace-nowrap hover:bg-paper hover:text-ink aria-pressed:bg-paper aria-pressed:text-ink stack:size-11 stack:justify-center stack:p-0"
            aria-pressed="false"
            aria-label="See inside: pull the layers apart"
          >
            <Icon name="layers" className="size-[22px]" />
            <span className="js-explode-label stack:hidden">See inside</span>
          </button>
        </div>
      </div>
      {/* right: the ingredients, live 3D. The paper sits under the canvas, the text above it */}
      <div className="js-panel absolute top-[84px] right-pad bottom-6 w-(--pw) text-ink stack:relative stack:inset-auto stack:flex stack:w-full stack:flex-none short:top-[58px] short:bottom-2">
        <div
          className="absolute inset-0 z-[1] rounded-[30px] bg-paper shadow-[0_40px_80px_-40px_rgba(0,0,0,.65)] stack:rounded-b-none"
          aria-hidden="true"
        />
        <div className="relative z-[3] flex h-full w-full flex-col p-[clamp(12px,1.1vw,18px)] stack:p-3 stack:pb-0">
          <div
            role="tablist"
            aria-label="Ingredients"
            className="js-tabs grid grid-cols-5 gap-1 rounded-[20px] bg-ink/[.06] p-1"
          >
            {TABS.map((tab) => (
              <button
                key={tab.cat}
                type="button"
                role="tab"
                id={`tab-${tab.cat}`}
                data-cat={tab.cat}
                aria-controls="cards"
                aria-selected={tab.selected}
                tabIndex={tab.tabIndex}
                className="js-tab group rounded-[16px] px-1 py-2 text-center transition-colors duration-300 hover:bg-ink/[.07] aria-selected:bg-ink aria-selected:text-paper"
              >
                <Icon name={tab.icon} className="mx-auto block size-5 opacity-80" />
                <span className="block font-display text-[clamp(21px,1.75vw,27px)] leading-[.95] uppercase stack:text-[23px]">
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-end justify-between gap-3 px-2 pt-4 pb-3 stack:pt-3 stack:pb-2 short:hidden">
            <div className="min-w-0">
              <h2 className="js-cat-title font-display text-[clamp(30px,2.5vw,40px)] leading-[.9] uppercase stack:text-[28px]">
                Pick your bun
              </h2>
              <p className="js-cat-hint mt-1 font-sans text-[14px] leading-snug text-ink/65 stack:text-[13px]">
                One bun. It holds everything together.
              </p>
            </div>
            <div className="js-side shrink-0" />
          </div>
          <div
            id="cards"
            role="tabpanel"
            className="js-cards -mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-2 stack:-mx-3 stack:flex-none stack:overflow-x-auto stack:overflow-y-hidden stack:px-3 stack:[scrollbar-width:none]"
            data-lenis-prevent=""
          >
            <div className="flex min-h-full flex-col [&>.grid:first-child]:flex-1 stack:min-h-0 stack:w-max stack:flex-row stack:gap-2 stack:pr-3 stack:[&>.grid:first-child]:flex-none">
              <div className="grid grid-cols-2 auto-rows-fr gap-2 stack:flex stack:shrink-0 short:grid-cols-3">
                {BUNS.map((bun) => (
                  <button
                    key={bun.id}
                    type="button"
                    className="js-card group relative flex flex-col rounded-[20px] border-2 border-ink/10 text-left transition-colors duration-300 hover:border-ink/40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-mustard aria-pressed:border-ink stack:w-[142px] stack:shrink-0 stack:snap-start short:w-auto"
                    data-id={bun.id}
                    data-cat="bun"
                    aria-pressed={bun.pressed}
                    data-on={bun.pressed}
                    aria-label={bun.label}
                  >
                    <span className="js-thumb relative block w-full overflow-hidden min-h-[clamp(92px,13vh,128px)] flex-1 stack:h-[104px] stack:min-h-0 stack:flex-none short:h-[70px] short:min-h-0 short:flex-none">
                      <img
                        src={asset(`img/3d/bun_${bun.id}.webp`)}
                        alt=""
                        width="199"
                        height="206"
                        className="absolute inset-0 size-full object-contain"
                      />
                    </span>
                    <span className="flex items-end justify-between gap-1.5 px-3 pb-2.5 stack:px-2.5">
                      <span className="min-w-0">
                        <span className="block font-display text-[clamp(21px,1.7vw,26px)] leading-[.92] uppercase stack:text-[21px] short:text-[17px]">
                          {bun.name}
                        </span>
                        <span className="js-delta mt-1 block font-mono text-[10.5px] tracking-[.04em] whitespace-nowrap uppercase opacity-65">
                          {bun.price}
                        </span>
                      </span>
                      <span className="js-mark grid size-6 shrink-0 place-items-center rounded-full bg-ink/[.08] short:size-5 text-ink transition-colors duration-300 group-aria-pressed:bg-ink group-aria-pressed:text-mustard">
                        <Icon name={bun.icon} className="size-[17px]" />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-auto pt-2.5">
            <div className="js-warn mb-2 stack:!hidden" hidden />
            <div
              className="js-sizes grid auto-cols-fr grid-flow-col gap-1 rounded-[18px] bg-ink/[.06] p-1"
              role="radiogroup"
              aria-label="Burger size"
            >
              {SIZES.map((option) => (
                <button
                  key={option.size}
                  type="button"
                  role="radio"
                  data-bsize={option.size}
                  className="size-opt"
                  aria-checked={option.checked}
                  tabIndex={option.tabIndex}
                >
                  <b>{option.name}</b>
                  <small>{option.price}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-4 border-t-2 border-ink/10 px-2 pt-3 stack:-mx-3 stack:sticky stack:bottom-0 stack:z-[5] stack:bg-paper stack:px-5 stack:pb-[max(14px,env(safe-area-inset-bottom))]">
            <div className="leading-none">
              <span className="js-price block font-display text-[clamp(40px,3.4vw,54px)] leading-[.85] tabular-nums stack:text-[42px]">
                $11.99
              </span>
              <span className="js-kcal mt-1.5 block font-mono text-[11px] tracking-[.08em] uppercase opacity-65">
                620 kcal
              </span>
            </div>
            <button
              type="button"
              data-order="build"
              className="js-add btn-red h-14 justify-center px-7 text-[16px] max-xl:px-5 stack:flex-1"
            >
              Add to bag
              <Icon name="arrow_forward" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
