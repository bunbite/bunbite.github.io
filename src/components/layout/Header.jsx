import Link from '@/components/ui/Link';
import DietMark from '@/components/ui/DietMark';
import Icon from '@/components/ui/Icon';

const PAGES = [
  { nav: 'craft', label: 'Craft', href: '/#craft' },
  { nav: 'burgers', label: 'Burgers' },
  { nav: 'customize', label: 'Customize', hide: 'max-xl:hidden' }, // no room for it on small laptops
  { nav: 'menu', label: 'Menu' },
  { nav: 'combos', label: 'Combos' },
  { nav: 'kids', label: 'Kids' },
  { nav: 'play', label: 'Play & Save' },
  { nav: 'contact', label: 'Contact', hide: 'max-[1420px]:hidden' },
];
// the line under a link grows when its page or section is open: aria-current is set by engine/core/nav.js
const PAGE_LINK =
  'nav-link relative py-1 opacity-80 transition-opacity hover:opacity-100 aria-[current=true]:opacity-100 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-500 aria-[current=true]:after:scale-x-100';
const ICON_LINK =
  'nav-link inline-flex items-center gap-1.5 font-sans text-[14px] font-medium tracking-[.06em] uppercase max-lg:hidden';
const MENU_LINE = 'absolute inset-x-2 h-[2px] bg-current transition-transform duration-500 ease-expo';

/** The bar on top. Its colours follow the section under it (engine/core/nav.js). */
export default function Header() {
  return (
    <header
      id="nav"
      data-scrolled="false"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-pad py-5 text-(--nav-fg) transition-[background-color,color,box-shadow,padding] duration-700 ease-expo data-[scrolled=true]:bg-(--nav-bg)/90 data-[scrolled=true]:py-3 data-[scrolled=true]:shadow-[0_1px_0_rgba(0,0,0,.1)] data-[scrolled=true]:backdrop-blur-md max-[480px]:py-4"
    >
      <nav
        className="flex gap-[clamp(13px,1.45vw,26px)] font-sans text-[14px] font-medium tracking-[.05em] whitespace-nowrap uppercase max-xl:text-[13px] max-lg:hidden"
        aria-label="Primary"
      >
        {PAGES.map(({ nav, label, href = `/${nav}`, hide }) => (
          <Link key={nav} href={href} data-nav={nav} className={hide ? `${PAGE_LINK} ${hide}` : PAGE_LINK}>
            {label}
          </Link>
        ))}
      </nav>
      <Link
        href="/"
        className="absolute left-1/2 -translate-x-1/2 font-logo text-[calc(30px*var(--logo-fit,1))] leading-none text-ketchup transition-colors duration-500 in-data-[dark=true]:text-paper max-lg:static max-lg:translate-x-0 max-[480px]:text-[calc(24px*var(--logo-fit,1))]"
        aria-label="BUNBITE home"
      >
        BUNBITE
      </Link>
      <div className="nav-right flex items-center gap-3">
        <DietSwitch />
        <Link href="/login" data-nav="login" title="Your account" className={`js-account ${ICON_LINK}`}>
          <Icon name="person" className="size-[19px]" />
          <span className="js-account-name nav-word">Log in</span>
        </Link>
        <Link href="/orders" data-nav="orders" title="Your orders" className={ICON_LINK}>
          <Icon name="receipt_long" className="size-[19px]" />
          <span className="nav-word">Orders</span>
        </Link>
        <button
          type="button"
          className="js-bag-open btn-red relative h-10 gap-2 px-5 text-[13px] whitespace-nowrap max-[480px]:h-10 max-[480px]:px-4 max-[480px]:text-[12px] in-data-[dark=true]:bg-paper in-data-[dark=true]:text-ink in-data-[dark=true]:shadow-none"
        >
          <Icon name="shopping_bag" className="size-[18px] max-[360px]:hidden" />
          <span className="js-bag-label">Order now</span>
          <span
            className="js-bag-count grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-[11px] text-ink"
            hidden
          >
            0
          </span>
        </button>
        <button
          id="menu-btn"
          className="group relative hidden size-10 max-lg:block"
          aria-label="Open menu"
          aria-expanded="false"
        >
          <i className={`${MENU_LINE} top-4 group-aria-expanded:translate-y-[3.5px] group-aria-expanded:rotate-45`} />
          <i
            className={`${MENU_LINE} top-[23px] group-aria-expanded:-translate-y-[3.5px] group-aria-expanded:-rotate-45`}
          />
        </button>
      </div>
    </header>
  );
}

/** The one Veg / Non-Veg switch of the whole site (engine/core/diet-view.js, the choice itself is in state/diet.js). */
function DietSwitch() {
  return (
    <div className="diet-switch" role="radiogroup" aria-label="Food preference">
      <button type="button" role="radio" data-set-diet="veg" aria-checked="false" aria-label="Veg" title="Veg">
        <DietMark diet="veg" decorative />
        <span>Veg</span>
      </button>
      <button
        type="button"
        role="radio"
        data-set-diet="nonveg"
        aria-checked="true"
        aria-label="Non-Veg"
        title="Non-Veg"
      >
        <DietMark diet="nonveg" decorative />
        <span>Non-Veg</span>
      </button>
    </div>
  );
}
