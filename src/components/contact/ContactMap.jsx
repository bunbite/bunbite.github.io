import Icon from '@/components/ui/Icon';

/** Address, opening hours and the 3D map (engine/pages/contact.js). */
export default function ContactMap() {
  return (
    <section
      className="contact-hero relative min-h-svh overflow-hidden bg-paper px-pad pt-[clamp(110px,15vh,150px)] pb-[clamp(30px,6vh,60px)] max-sm:pt-[96px] text-ink lg:grid lg:grid-cols-[minmax(0,.66fr)_minmax(0,1.34fr)] lg:gap-[clamp(8px,1.5vw,28px)]"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110] right-auto left-[-1vw] stack:hidden" aria-hidden="true">
        Hello
      </span>
      <div className="contact-info relative z-[3] flex flex-col justify-center">
        <p data-edit="contact.1" data-split="line" className="eyebrow">
          Visit · Call · Write
        </p>
        <h1
          data-edit="contact.2"
          data-split="head"
          className="font-display text-[clamp(64px,min(6.3vw,14vh),150px)] leading-[.84] uppercase stack:text-[clamp(64px,17vw,120px)]"
        >
          Come say{' '}
          <span className="whitespace-nowrap">
            hi<span className="dot">.</span>
          </span>
        </h1>
        <p
          data-reveal=""
          className="js-open group mt-5 inline-flex items-center gap-2 self-start rounded-full bg-ink/[.06] px-4 py-2 font-mono text-[12px] tracking-[.12em] uppercase"
          data-open="true"
        >
          <i className="live-dot block size-2.5 rounded-full bg-[#2f9e5b] group-data-[open=false]:bg-ketchup" />
          <span>Open now</span>
        </p>
        <ul className="mt-7 grid gap-5 font-sans text-[17px] leading-snug">
          <li data-reveal="" className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
              <Icon name="location_on" className="size-6" />
            </span>
            <div>
              <span data-shop="street" className="block font-semibold uppercase tracking-[.03em]">
                26 Layer Lane
              </span>
              <span data-shop="area" className="block opacity-75">
                Midtown, New York, NY 10018
              </span>
            </div>
          </li>
          <li data-reveal="" className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
              <Icon name="call" className="size-6" />
            </span>
            <a data-shop="phone-link" href="tel:+12125550142" className="group">
              <span className="block font-mono text-[11px] tracking-[.16em] uppercase opacity-60">Call</span>
              <span data-shop="phone" className="block font-semibold tracking-[.03em] group-hover:text-ketchup">
                +1 (212) 555-0142
              </span>
            </a>
          </li>
          <li data-reveal="" className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
              <Icon name="mail" className="size-6" />
            </span>
            <a data-shop="email-link" href="mailto:hello@bunbite.example" className="group">
              <span className="block font-mono text-[11px] tracking-[.16em] uppercase opacity-60">Email</span>
              <span data-shop="email" className="block font-semibold tracking-[.03em] group-hover:text-ketchup">
                hello@bunbite.example
              </span>
            </a>
          </li>
          <li data-reveal="" className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper">
              <Icon name="schedule" className="size-6" />
            </span>
            <dl className="js-hours w-full max-w-[320px] font-sans text-[15px]" />
          </li>
        </ul>
        <div data-reveal="" className="mt-8 flex flex-wrap gap-3">
          <a
            data-shop="maps-link"
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener"
            className="pill btn-red"
          >
            Get directions
            <Icon name="arrow_outward" />
          </a>
          <a href="#write" className="pill btn-line">
            Write to us
          </a>
        </div>
      </div>
      {/* 3D map: runs to the screen edge; the town fades into the page instead of sitting in a dark card */}
      <div className="relative -mx-pad mt-8 h-[min(70svh,640px)] lg:mt-0 lg:mr-[calc(-1*var(--spacing-pad))] lg:ml-0 lg:h-auto lg:min-h-[calc(100svh-clamp(140px,21vh,210px))]">
        <div
          className="js-map absolute inset-0 z-[3] cursor-grab active:cursor-grabbing"
          role="application"
          aria-label="Interactive 3D map showing BUNBITE on Layer Lane, New York"
        >
          {/* soft edges: the town melts into the page colour */}
          <div
            className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(to_bottom,#f4ecdd_0%,rgba(244,236,221,0)_22%,rgba(244,236,221,0)_86%,#f4ecdd_100%),linear-gradient(to_right,#f4ecdd_0%,rgba(244,236,221,0)_9%,rgba(244,236,221,0)_94%,#f4ecdd_100%)] lg:bg-[linear-gradient(to_bottom,#f4ecdd_0%,rgba(244,236,221,0)_20%,rgba(244,236,221,0)_88%,#f4ecdd_100%),linear-gradient(to_right,#f4ecdd_0%,rgba(244,236,221,0)_14%,rgba(244,236,221,0)_100%)]"
            aria-hidden="true"
          />
          {/* info card that sits on the pin */}
          <div className="js-tip absolute z-[5] w-[min(290px,78%)] origin-bottom rounded-[22px] bg-paper p-5 text-ink shadow-[0_24px_50px_-18px_rgba(0,0,0,.7)] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-[10px] after:border-transparent after:border-t-paper">
            <button
              className="js-tip-close absolute top-3 right-3 grid size-8 place-items-center rounded-full hover:bg-ink/10"
              aria-label="Close"
            >
              <Icon name="close" className="size-[18px]" />
            </button>
            <span className="font-logo text-[22px] leading-none text-ketchup">BUNBITE</span>
            <p className="mt-2 font-sans text-[15px] leading-snug">
              <span data-shop="street">26 Layer Lane</span>
              <br />
              <span data-shop="area" className="opacity-75">
                Midtown, New York, NY 10018
              </span>
            </p>
            <p
              className="js-open group mt-3 inline-flex items-center gap-2 font-mono text-[11px] tracking-[.1em] uppercase"
              data-open="true"
            >
              <i className="block size-2 rounded-full bg-[#2f9e5b] group-data-[open=false]:bg-ketchup" />
              <span>Open now</span>
            </p>
            <a
              data-shop="maps-link"
              href="https://www.google.com/maps"
              target="_blank"
              rel="noopener"
              className="mt-3 flex items-center justify-between rounded-full bg-ink px-4 py-2.5 font-sans text-[13px] font-semibold tracking-[.06em] text-paper uppercase hover:bg-ketchup"
            >
              Directions
              <Icon name="arrow_outward" />
            </a>
          </div>
          <div className="map-ui pointer-events-none absolute inset-x-pad bottom-5 z-[4] flex items-end justify-between gap-3 lg:right-pad lg:left-[14%]">
            <p className="js-hint pointer-events-none rounded-full bg-ink px-4 py-2 font-mono text-[11px] tracking-[.12em] text-paper uppercase">
              <span className="pointer-coarse:hidden">Drag to orbit · click, then scroll to zoom</span>
              <span className="hidden pointer-coarse:inline"> Two fingers to move · tap the pin </span>
            </p>
            <div className="pointer-events-auto flex flex-col gap-2">
              <button
                className="js-zin grid size-11 place-items-center rounded-full bg-paper text-ink shadow-md hover:bg-mustard"
                aria-label="Zoom in"
              >
                <Icon name="add" className="size-[21px]" />
              </button>
              <button
                className="js-zout grid size-11 place-items-center rounded-full bg-paper text-ink shadow-md hover:bg-mustard"
                aria-label="Zoom out"
              >
                <Icon name="remove" className="size-[21px]" />
              </button>
              <button
                className="js-reset grid size-11 place-items-center rounded-full bg-ketchup text-paper shadow-md hover:bg-ink"
                aria-label="Back to BUNBITE"
              >
                <Icon name="my_location" className="size-[24px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
