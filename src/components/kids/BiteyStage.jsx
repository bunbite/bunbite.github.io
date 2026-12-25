import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';

const BURGERS = [
  {
    id: 'little',
    checked: 'true',
    diet: 'nonveg',
    onlyFor: 'nonveg',
    name: 'Little Stack',
    text: 'Smashed patty, cheddar, soft bun',
  },
  { id: 'aloo', checked: 'false', diet: 'veg', name: 'Little Aloo', text: 'Crispy aloo patty, cheddar, soft bun' },
];

const DRINKS = [
  { id: 'cola', checked: 'false', label: 'Cola', style: { background: '#c8231b' } },
  { id: 'lime', checked: 'false', label: 'Lime', style: { background: '#1f4a33' } },
  { id: 'orange', checked: 'true', label: 'Orange', style: { background: '#f2b32a' } },
];

const TOYS = [
  { id: 'zing', pressed: 'true', name: 'Zing' },
  { id: 'buggy', pressed: 'false', name: 'Bun Buggy' },
  { id: 'fizz', pressed: 'false', name: 'Fizz' },
  { id: 'sir', pressed: 'false', name: 'Sir Stacks' },
  { id: 'snail', pressed: 'false', name: 'Wedge' },
  { id: 'seed', pressed: 'false', name: 'Mystery Seed' },
];

/** Bitey, the kids’ box: a lunch box whose lid is a mouth (engine/pages/kids.js). */
export default function BiteyStage() {
  return (
    <section
      className="js-kids relative min-h-svh overflow-clip bg-pickle text-paper stack:flex short:flex stack:flex-col short:flex-col stack:pt-[74px] short:pt-[74px]"
      data-bg="#1f4a33"
      data-theme="dark"
      aria-label="Bitey, the kids' box"
    >
      <div className="halftone pointer-events-none absolute inset-0 z-0 opacity-[.07]" aria-hidden="true" />
      <span
        className="ghost-word [--gc:currentColor] right-auto left-[22vw] bottom-[-2vw] text-[26vw] stack:top-[8vh] short:top-[8vh] stack:left-[-2vw] short:left-[-2vw]"
        aria-hidden="true"
      >
        Chomp
      </span>
      <div className="js-hero-text absolute top-1/2 left-pad z-[3] w-[min(25vw,390px)] -translate-y-[52%] stack:static short:static stack:w-auto short:w-auto stack:translate-y-0 short:translate-y-0 stack:px-pad short:px-pad">
        <p data-edit="kids.1" data-split="line" className="eyebrow text-mustard stack:mb-1 short:mb-1">
          The kids’ box · for small humans
        </p>
        <h1
          data-edit="kids.2"
          data-split="head"
          className="font-display text-[clamp(72px,8.6vw,164px)] leading-[.84] uppercase stack:text-[clamp(52px,15vw,104px)] short:text-[clamp(52px,15vw,104px)]"
        >
          Meet
          <br className="stack:hidden short:hidden" />{' '}
          <span className="whitespace-nowrap">
            Bitey<span className="text-mustard">.</span>
          </span>
        </h1>
        <p
          data-edit="kids.3"
          data-split="body"
          className="lede text-paper/85 stack:my-2 short:my-2 stack:text-[15px] short:text-[15px]"
        >
          A lunch box with a big mouth. Inside: a little burger, small fries, a small drink and one toy to keep.
        </p>
        <p data-reveal="" className="font-marker text-[22px] text-mustard stack:hidden short:hidden">
          Tap him. He doesn’t bite. Much.
        </p>
      </div>
      <div
        className="js-stage absolute top-[84px] right-[calc(var(--spacing-pad)+clamp(300px,25vw,370px))] bottom-4 left-[calc(var(--spacing-pad)+min(24vw,370px))] z-[3] cursor-pointer touch-pan-y stack:relative short:relative stack:inset-auto short:inset-auto stack:h-[clamp(290px,46svh,560px)] short:h-[clamp(290px,46svh,560px)] stack:w-full short:w-full"
        role="button"
        tabIndex="0"
        aria-label="Tap Bitey! Bitey in 3D: a tap opens or closes his mouth."
      >
        <span
          className="js-hint wiggle pointer-events-none absolute top-[12%] right-[6%] z-[2] grid size-[92px] place-items-center rounded-full bg-mustard text-center font-marker text-[17px] leading-[.95] text-ink shadow-[0_10px_24px_-8px_rgba(0,0,0,.45)] stack:size-[74px] short:size-[74px] stack:text-[14px] short:text-[14px]"
          aria-hidden="true"
        >
          Tap
          <br />
          Bitey!
        </span>
      </div>
      <div className="js-ticket absolute top-1/2 right-pad z-[3] w-[clamp(300px,25vw,370px)] -translate-y-[47%] rounded-[28px] bg-paper p-6 text-ink shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)] stack:static short:static stack:mx-pad short:mx-pad stack:mb-10 short:mb-10 stack:w-auto short:w-auto stack:translate-y-0 short:translate-y-0">
        <h2 className="font-display text-[clamp(36px,3vw,48px)] leading-none uppercase">Pack your Bitey</h2>
        <p className="mt-4 mb-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-65">1 · Little burger</p>
        <div role="radiogroup" aria-label="Little burger" className="grid gap-2">
          {BURGERS.map((burger) => (
            <button
              key={burger.id}
              type="button"
              role="radio"
              data-for-diet={burger.onlyFor}
              data-kid={burger.id}
              aria-checked={burger.checked}
              className="flex w-full items-center gap-3 rounded-xl border-2 border-ink/12 px-3.5 py-2.5 text-left transition-colors duration-300 hover:border-ink aria-checked:border-ink aria-checked:bg-ink aria-checked:text-paper"
            >
              <DietMark diet={burger.diet} className="size-[18px] shrink-0" />
              <span className="min-w-0 flex-1">
                <b className="block font-display text-[25px] leading-none font-normal uppercase">{burger.name}</b>
                <span className="block truncate font-sans text-[13px] opacity-75">{burger.text}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 mb-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-65">2 · Small drink</p>
        <div role="radiogroup" aria-label="Small drink" className="flex gap-2">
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
        <p className="mt-4 mb-2 font-mono text-[11px] tracking-[.14em] uppercase opacity-65">3 · One toy</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Toy">
          {TOYS.map((toy) => (
            <button
              key={toy.id}
              type="button"
              data-toy={toy.id}
              aria-pressed={toy.pressed}
              className="h-9 rounded-full border-2 border-ink/12 px-3 font-sans text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 hover:border-ink aria-pressed:border-ink aria-pressed:bg-mustard"
            >
              {toy.name}
            </button>
          ))}
        </div>
        <p className="mt-3 min-h-[2.8em] font-sans text-[14px] leading-[1.4] text-ink/75" aria-live="polite">
          <b className="js-toy-name font-semibold text-ink">Zing</b>.{' '}
          <span className="js-toy-line">Hatched from a jalapeño. Mostly polite.</span>
        </p>
        <div className="mt-3 flex items-center justify-between gap-4">
          <span className="js-price font-display text-[50px] leading-[.85]">$8.99</span>
          <button
            type="button"
            data-order="bitey-little-orange-zing"
            className="js-add btn-red h-14 px-6 text-[15px] whitespace-nowrap max-xl:h-12 max-xl:px-4 max-xl:text-[13px]"
          >
            Add to bag
            <Icon name="arrow_forward" />
          </button>
        </div>
      </div>
    </section>
  );
}
