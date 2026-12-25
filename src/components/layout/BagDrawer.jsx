import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';
import { nameOf, priceOf } from '@/data/lookup';

const BURGERS = [
  { id: 'classic', onlyFor: 'nonveg' },
  { id: 'double', onlyFor: 'nonveg' },
  { id: 'fire', onlyFor: 'nonveg' },
  { id: 'garden' },
  { id: 'paneer', onlyFor: 'veg' },
  { id: 'aloo', onlyFor: 'veg' },
  { id: 'forest', onlyFor: 'veg' },
  { id: 'little', onlyFor: 'nonveg' },
];

/** The bag: slides in from the right. Any element with data-order adds to it. Lines, checkout and bill are filled in by engine/shop/bag.js. */
export default function BagDrawer() {
  return (
    <div id="bag" className="fixed inset-0 z-[72] hidden" role="dialog" aria-modal="true" aria-labelledby="bag-title">
      {' '}
      <div className="bag-backdrop absolute inset-0 bg-ink/55 backdrop-blur-[3px]" />{' '}
      <aside className="bag-panel absolute top-0 right-0 bottom-0 flex w-[min(470px,100vw)] flex-col bg-paper text-ink shadow-[-30px_0_70px_-30px_rgba(0,0,0,.5)]">
        <header className="js-in flex items-center justify-between border-b-2 border-ink/10 px-6 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="js-bag-back grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink/15 hover:border-ink"
              aria-label="Back to your bag"
              hidden
            >
              <Icon name="arrow_back" className="size-[21px]" />
            </button>
            <div className="min-w-0">
              <h2 id="bag-title" className="font-display text-[44px] leading-[.85] uppercase">
                Your bag
              </h2>
              <span className="js-bag-n block truncate font-sans text-[14px] font-medium text-ink/70">Empty</span>
            </div>
          </div>
          <button
            type="button"
            className="js-bag-close grid size-11 place-items-center rounded-full bg-ink text-paper transition-transform duration-300 hover:rotate-90"
            aria-label="Close bag"
          >
            <Icon name="close" className="size-[21px]" />
          </button>
        </header>
        <div
          className="js-bag-scroll flex-1 overflow-y-auto overscroll-contain px-6 pb-6 max-[400px]:px-4"
          data-lenis-prevent=""
        >
          <ul className="js-bag-lines js-in" hidden />
          <div className="js-bag-empty js-in py-8">
            <p className="font-display text-[38px] leading-[.9] uppercase">
              Nothing stacked yet<span className="dot">.</span>
            </p>
            <p className="mt-2 font-sans text-[15px] text-ink/70">
              Pick a burger — every one is made to order in 12 minutes.
            </p>
            <ul className="mt-5 grid gap-2">
              {BURGERS.map((burger) => (
                <li key={burger.id} data-for-diet={burger.onlyFor} data-item={burger.id}>
                  <button
                    type="button"
                    data-add={burger.id}
                    className="flex w-full items-center justify-between rounded-2xl border-2 border-ink/12 px-4 py-3 text-left transition-colors hover:border-ink hover:bg-ink/[.04]"
                  >
                    <span data-name={burger.id} className="font-display text-[26px] leading-none uppercase">
                      {nameOf(burger.id)}
                    </span>
                    <span className="font-sans text-[15px] font-semibold">
                      <span data-price={burger.id}>{priceOf(burger.id)}</span>{' '}
                      <span className="ml-2 inline-grid size-7 place-items-center rounded-full bg-ketchup text-paper">
                        <Icon name="add" className="size-5" />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="js-bag-more" hidden />
          {/* delivery, pickup or dine-in, notes, allergies, coupon, tip and the bill: src/engine/shop/bag.js */}
          <div className="js-co" hidden />
        </div>
        <footer className="js-in border-t-2 border-ink/10 px-6 py-5">
          <p
            className="js-bag-err mb-2 font-sans text-[14px] font-semibold text-ketchup empty:hidden"
            aria-live="polite"
          />
          <div className="js-bag-checkout grid gap-2" hidden>
            <button type="button" className="js-checkout btn-red h-14 w-full justify-center text-[16px]">
              <span>Checkout</span>
              <Icon name="arrow_forward" />
            </button>
            <button
              type="button"
              className="js-place btn-red h-14 w-full justify-center text-[16px] disabled:opacity-70"
            >
              <span>Place order</span>
            </button>
          </div>
          <Link
            href="/orders"
            className="mt-3 block text-center font-sans text-[14px] font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup"
          >
            My orders
          </Link>
        </footer>
      </aside>{' '}
    </div>
  );
}
