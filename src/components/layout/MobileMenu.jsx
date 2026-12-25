import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const LINKS = [
  { href: '/menu', label: 'Menu', icon: 'restaurant' },
  { href: '/burgers', label: 'Burgers', icon: 'lunch_dining' },
  { href: '/customize', label: 'Customize', icon: 'tune' },
  { href: '/combos', label: 'Combos', icon: 'takeout_dining' },
  { href: '/kids', label: 'Kids', icon: 'toys' },
  { href: '/play', label: 'Play & Save', icon: 'sports_esports' },
];

/** The full-screen menu on phones and tablets. */
export default function MobileMenu() {
  return (
    <div
      id="mobile-menu"
      data-open="false"
      inert
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-ketchup px-pad pt-[84px] pb-[max(22px,env(safe-area-inset-bottom))] text-paper transition-[clip-path] duration-700 ease-expo [clip-path:inset(0_0_100%_0)] data-[open=true]:[clip-path:inset(0_0_0_0)]"
    >
      <nav className="grid font-display text-[clamp(30px,5.6svh,60px)] leading-none uppercase" aria-label="Pages">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-4 border-b-2 border-paper/15 py-[clamp(9px,1.55svh,18px)]"
          >
            <Icon name={link.icon} className="size-[.72em] text-mustard" />
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="mt-5 grid grid-cols-2 gap-2 font-sans text-[15px] font-semibold tracking-[.03em] uppercase">
        <Link href="/orders" className="flex h-12 items-center gap-2.5 rounded-2xl bg-paper/12 px-4">
          <Icon name="receipt_long" className="size-5" />
          My orders
        </Link>
        <Link href="/login" className="js-account flex h-12 items-center gap-2.5 rounded-2xl bg-paper/12 px-4">
          <Icon name="person" className="size-5" />
          <span className="js-account-name truncate">Log in</span>
        </Link>
        <Link href="/contact" className="flex h-12 items-center gap-2.5 rounded-2xl bg-paper/12 px-4">
          <Icon name="location_on" className="size-5" />
          Contact
        </Link>
        <Link href="/#craft" className="flex h-12 items-center gap-2.5 rounded-2xl bg-paper/12 px-4">
          <Icon name="layers" className="size-5" />
          Our craft
        </Link>
      </div>
      <Link
        href="/menu"
        data-order="classic"
        className="btn mt-3 h-14 shrink-0 justify-center bg-paper text-[16px] text-ink"
      >
        <Icon name="shopping_bag" className="size-[22px]" />
        Order now
      </Link>
    </div>
  );
}
