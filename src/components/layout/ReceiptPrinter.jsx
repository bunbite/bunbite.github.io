import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** A receipt printer that prints the order. The paper is written by engine/shop/receipt.js. */
export default function ReceiptPrinter() {
  return (
    <div
      id="order"
      className="fixed inset-0 z-[75] hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Your order receipt"
    >
      {' '}
      <div className="order-backdrop absolute inset-0 bg-ink/70 backdrop-blur-[6px]" />{' '}
      <div className="order-scroll absolute inset-0 overflow-y-auto overscroll-contain" data-lenis-prevent="">
        <div className="flex min-h-full flex-col items-center px-4 pt-[clamp(14px,3.5vh,40px)] pb-6">
          <button
            className="order-close fixed top-5 right-5 z-10 grid size-11 place-items-center rounded-full bg-paper text-ink transition-transform duration-300 hover:rotate-90"
            aria-label="Close receipt"
          >
            <Icon name="close" className="size-[24px]" />
          </button>
          {/* printer + paper scale together so the whole bill fits the screen */}
          <div className="printer-stage flex origin-top flex-col items-center">
            <div className="printer relative z-[2] w-[min(460px,94vw)]">
              <div className="relative h-[54px] rounded-t-[18px] rounded-b-[6px] bg-[linear-gradient(180deg,#3a3633,#1b1917_60%,#121110)] shadow-[0_18px_40px_-12px_rgba(0,0,0,.8),inset_0_1px_0_rgba(255,255,255,.18)]">
                <span className="absolute top-1/2 left-5 -translate-y-1/2 font-logo text-[13px] tracking-[.1em] text-white/35">
                  BUNBITE · POS
                </span>
                <span className="printer-led absolute top-1/2 right-6 size-2 -translate-y-1/2 rounded-full bg-[#38e07a] shadow-[0_0_10px_#38e07a]" />
                <span className="absolute top-1/2 right-11 h-[3px] w-10 -translate-y-1/2 rounded-full bg-black/60" />
              </div>
              <div className="relative mx-auto -mt-[6px] h-[14px] w-[calc(100%-26px)] rounded-full bg-[#0b0a09] shadow-[inset_0_3px_6px_rgba(0,0,0,.9),0_1px_0_rgba(255,255,255,.12)]" />
            </div>
            {/* paper comes out of the slot */}
            <div className="paper-mask relative z-[1] -mt-[8px] w-[calc(min(460px,94vw)-44px)] overflow-hidden pb-6">
              <div className="receipt-swing origin-top">
                <div className="receipt zigzag relative bg-receipt px-[clamp(18px,5vw,30px)] pt-7 pb-9 font-mono text-[12.5px] leading-[1.55] text-[#2b2724] shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)]">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/15 to-transparent" />
                  <div className="receipt-body" />
                </div>
              </div>
            </div>
          </div>
          <p
            className="js-reward-hint mt-1 mb-2 w-full max-w-[440px] rounded-2xl bg-mustard px-4 py-2.5 text-center font-sans text-[15px] leading-snug text-ink"
            hidden
          />
          <div className="order-actions mt-2 flex flex-wrap justify-center gap-3 opacity-0">
            <Link href="/track" className="order-track btn bg-mustard text-ink hover:bg-paper">
              Track order
              <Icon name="arrow_forward" />
            </Link>
            <Link href="/orders" className="order-list btn bg-paper text-ink hover:bg-ketchup hover:text-paper">
              My orders
            </Link>
            <button className="order-done btn border-2 border-paper/60 text-paper hover:bg-paper hover:text-ink">
              Done
            </button>
            <Link href="/menu" className="order-more hidden">
              {' '}
              Order more{' '}
            </Link>
          </div>
        </div>
      </div>{' '}
    </div>
  );
}
