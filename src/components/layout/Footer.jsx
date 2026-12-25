import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

export default function Footer() {
  return (
    <footer
      id="footer"
      className="relative z-[3] overflow-hidden bg-ketchup px-pad pt-24 pb-10 text-paper"
      data-bg="#c8231b"
      data-theme="dark"
    >
      <div className="flex flex-wrap items-end justify-between gap-8">
        <h2 data-edit="footer.1" data-split="head" className="t-sec max-w-[12ch] text-paper">
          Come{' '}
          <span className="whitespace-nowrap">
            hungry<span className="text-mustard">.</span>
          </span>
        </h2>
        <div data-reveal="">
          <Link href="/menu" data-order="classic" className="btn bg-paper text-ink hover:bg-ink hover:text-paper">
            Order now
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      <div className="mt-16 grid grid-cols-3 gap-8 border-t-2 border-paper/25 pt-8 font-sans max-md:grid-cols-1">
        <div>
          <h3 data-edit="footer.2" data-split="line" className="mb-3 font-mono text-xs tracking-[.16em] uppercase">
            Visit
          </h3>
          <p data-edit="footer.3" data-split="body" className="text-lg leading-snug">
            Open daily from 11:00
            <br />
            26 Layer Lane, New York
          </p>
          <Link href="/contact" className="mt-2 inline-block text-lg hover:text-mustard">
            Find us on the map <Icon name="arrow_forward" />
          </Link>
        </div>
        <div>
          <h3 data-edit="footer.4" data-split="line" className="mb-3 font-mono text-xs tracking-[.16em] uppercase">
            Order
          </h3>
          <p className="text-lg leading-snug">
            <Link href="/menu" className="hover:text-mustard">
              Menu & delivery
            </Link>
            <br />
            <Link href="/customize" className="hover:text-mustard">
              Build your own
            </Link>
            <br />
            <Link href="/combos" className="hover:text-mustard">
              Combos
            </Link>
            <br />
            <Link href="/kids" className="hover:text-mustard">
              Kids’ box
            </Link>
            <br />
            <Link href="/track" className="hover:text-mustard">
              Track your order
            </Link>
            <br />
            <Link href="/play" className="hover:text-mustard">
              Play & save
            </Link>
          </p>
        </div>
        <div>
          <h3 data-edit="footer.5" data-split="line" className="mb-3 font-mono text-xs tracking-[.16em] uppercase">
            Say hello
          </h3>
          <p className="text-lg leading-snug">
            <a href="mailto:hello@bunbite.example" className="hover:text-mustard">
              hello@bunbite.example
            </a>
            <br />
            <Link href="/contact#write" className="hover:text-mustard">
              Send us a message
            </Link>
            <br />
            <Link href="/login" className="hover:text-mustard">
              Your account
            </Link>
          </p>
        </div>
      </div>
      <div
        data-split="head"
        className="mt-14 font-logo text-[calc(clamp(56px,15.5vw,300px)*var(--logo-fit,1))] leading-[.8] text-paper"
      >
        BUNBITE
      </div>
      <div className="mt-8 flex items-end justify-between gap-x-6 font-mono text-xs tracking-[.12em] uppercase">
        <span>© 2026 BUNBITE</span>
        <span>Built in layers</span>
      </div>
    </footer>
  );
}
