import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** Rewards, orders in progress and past orders. The lists are filled in by engine/pages/orders.js. */
export default function OrdersOverview() {
  return (
    <section
      className="orders-hero relative min-h-svh overflow-hidden bg-paper px-pad pt-[clamp(110px,16vh,160px)] pb-[clamp(60px,10vh,110px)] max-sm:pt-[100px] max-sm:pb-12 text-ink"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <span className="ghost-word [--gc:#141110] stack:hidden" aria-hidden="true">
        Orders
      </span>
      <div className="relative z-[3] flex flex-wrap items-end justify-between gap-6">
        <div>
          <p data-edit="orders.1" data-split="line" className="eyebrow">
            Your orders · live status
          </p>
          <h1 data-edit="orders.2" data-split="head" className="t-hero">
            My{' '}
            <span className="whitespace-nowrap">
              orders<span className="dot">.</span>
            </span>
          </h1>
        </div>
        <div data-reveal="" className="flex flex-wrap items-center gap-3 pb-3">
          <span className="js-summary empty:hidden font-mono text-[12px] tracking-[.12em] uppercase opacity-70" />
          <Link href="/menu" className="pill btn-red">
            Order something new
            <Icon name="arrow_forward" />
          </Link>
        </div>
      </div>
      {/* filled in by src/engine/pages/orders.js from the saved orders */}
      <div className="js-rewards relative z-[3] mt-10 empty:hidden">
        <div className="first-look">
          <h2 className="mb-4 font-display text-[clamp(34px,3.4vw,48px)] leading-[.9] uppercase">Rewards</h2>
          <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
            <div className="flex items-center gap-4 rounded-[24px] border-2 border-dashed border-ink/25 px-5 py-4 font-sans text-[16px] leading-snug">
              <Icon name="redeem" className="size-9 text-ketchup" />
              <span>
                <b className="font-semibold">15% off your next order.</b> You get the coupon as soon as your first order
                has arrived.
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="js-order-tabs relative z-[3] mt-12 flex gap-2" role="tablist" aria-label="Which orders" hidden>
        <button type="button" role="tab" data-tab="now" className="tab">
          In progress <span />
        </button>
        <button type="button" role="tab" data-tab="past" className="tab">
          Past orders <span />
        </button>
      </div>
      <ol className="js-orders relative z-[3] mt-5 grid gap-4" />
      <div className="js-orders-empty relative z-[3] mt-12 hidden flex-col items-center rounded-[32px] border-2 border-dashed border-ink/20 px-6 py-16 text-center">
        <svg viewBox="0 0 200 120" className="w-[min(260px,70vw)]" aria-hidden="true">
          <ellipse cx="100" cy="86" rx="92" ry="26" fill="#eadfcb" />
          <ellipse
            cx="100"
            cy="80"
            rx="74"
            ry="18"
            fill="#f9f4ea"
            stroke="#141110"
            strokeOpacity=".12"
            strokeWidth="2"
          />
          <g fill="#c77a35">
            <circle cx="76" cy="78" r="2.4" />
            <circle cx="86" cy="83" r="1.6" />
            <circle cx="118" cy="76" r="2" />
            <circle cx="128" cy="82" r="1.4" />
          </g>
          <g fill="none" stroke="#141110" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round">
            <path d="M86 52c-6-8 6-12 0-20s6-12 0-20" />
            <path d="M102 50c-6-8 6-12 0-20s6-12 0-20" />
            <path d="M118 52c-6-8 6-12 0-20s6-12 0-20" />
          </g>
        </svg>
        <h2 className="mt-6 font-display text-[clamp(44px,5vw,72px)] leading-[.9] uppercase">
          Nothing on the plate yet<span className="dot">.</span>
        </h2>
        <p className="mt-3 max-w-[40ch] font-sans text-[17px] leading-snug text-ink/70">
          Your orders will show up here with their live status — from the kitchen to your door.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="pill btn-red">
            Browse the menu
            <Icon name="arrow_forward" />
          </Link>
          <Link href="/play" className="pill btn-line">
            Win a discount first
          </Link>
        </div>
      </div>
    </section>
  );
}
