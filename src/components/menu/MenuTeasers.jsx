import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** The two pictures that lead to the trays and the kids’ box. */
export default function MenuTeasers() {
  return (
    <section className="relative grid grid-cols-2 max-lg:grid-cols-1" data-bg="#c8231b" data-theme="dark">
      <Link
        href="/combos"
        data-block="menu.combos"
        data-teaser="tray"
        className="group relative flex min-h-[560px] flex-col overflow-hidden bg-ketchup text-paper max-lg:min-h-0"
      >
        <div className="relative z-[2] px-pad pt-[clamp(48px,8vh,84px)]">
          <p data-edit="menu.32" data-split="line" className="eyebrow">
            Burger + fries + drink + side
          </p>
          <h2
            data-edit="menu.33"
            data-split="head"
            className="font-display text-[clamp(64px,7.4vw,140px)] leading-[.84] uppercase"
          >
            Make it
            <br />a{' '}
            <span className="whitespace-nowrap">
              tray<span className="text-mustard">.</span>
            </span>
          </h2>
          <p
            className="mt-4 max-w-[360px] font-sans text-[17px] leading-[1.45] text-paper"
            data-veg-html="Two veg Stack Trays, packed so everything has its own place."
          >
            Four Stack Trays, packed so everything has its own place.
          </p>
        </div>
        <canvas className="mt-auto block aspect-[1.7] w-full" role="img" aria-label="See the combos in 3D" />
        <span className="btn absolute right-pad bottom-8 z-[2] bg-paper text-ink transition-transform group-hover:-translate-y-1 max-sm:right-auto max-sm:left-pad">
          See the combos
          <Icon name="arrow_forward" />
        </span>
      </Link>
      <Link
        href="/kids"
        data-block="menu.kids"
        data-teaser="bitey"
        className="group relative flex min-h-[560px] flex-col overflow-hidden bg-pickle text-paper max-lg:min-h-0"
      >
        <div className="relative z-[2] px-pad pt-[clamp(48px,8vh,84px)]">
          <p data-edit="menu.34" data-split="line" className="eyebrow">
            For small humans
          </p>
          <h2
            data-edit="menu.35"
            data-split="head"
            className="font-display text-[clamp(64px,7.4vw,140px)] leading-[.84] uppercase"
          >
            Feed
            <br />
            <span className="whitespace-nowrap">
              Bitey<span className="text-mustard">.</span>
            </span>
          </h2>
          <p className="mt-4 max-w-[360px] font-sans text-[17px] leading-[1.45] text-paper">
            A kids’ box with a mouth, a little burger and a toy inside.
          </p>
        </div>
        <canvas className="mt-auto block aspect-[1.7] w-full" role="img" aria-label="Meet Bitey in 3D" />
        <span className="btn absolute right-pad bottom-8 z-[2] bg-paper text-ink transition-transform group-hover:-translate-y-1 max-sm:right-auto max-sm:left-pad">
          Meet Bitey
          <Icon name="arrow_forward" />
        </span>
      </Link>
    </section>
  );
}
