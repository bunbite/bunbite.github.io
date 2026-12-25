import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const COINS = [
  { points: '+1', fill: '#f2b32a', stroke: '#b97d16', name: 'BUNBITE coin' },
  { points: '+5', fill: '#f2b32a', stroke: '#b97d16', name: 'Big gold coin' },
  { points: '+10', fill: '#c8231b', stroke: '#ffc94a', name: 'Ruby coin, rare' },
];

const REWARDS = [
  { percent: '10%', short: 'at 10', points: '10+ points' },
  { percent: '15%', short: 'at 20', points: '20+ points' },
  { percent: '20%', short: 'at 30', points: '30+ points' },
];

/** Play & Save: catch the coins, win a code (engine/pages/play.js). */
export default function GameStage() {
  return (
    <section
      className="game relative h-svh min-h-[600px] short:min-h-[340px] max-sm:min-h-[540px] overflow-hidden bg-ketchup text-paper select-none"
      data-bg="#c8231b"
      data-theme="dark"
    >
      <div className="sunburst pointer-events-none absolute -inset-[40%] z-0 opacity-[.13]" aria-hidden="true" />
      {/* the game: the shared canvas draws into this box; pointer / touch / arrow keys move the box */}
      <div className="js-stage absolute inset-0 z-[3]" aria-hidden="true" />
      <div className="js-flash pointer-events-none absolute inset-0 z-[4] bg-ink opacity-0" />
      <div className="js-fx pointer-events-none absolute inset-0 z-[6]" />
      {/* start: the invitation in the middle, points on the left and discounts on the right below it */}
      <div className="js-screen-start pointer-events-none absolute inset-0 z-[5] flex flex-col px-pad pt-[84px] stack:pt-[74px] pb-[clamp(18px,3.4vh,34px)] short:pt-14 short:pb-3">
        <div className="js-invite mx-auto flex w-full max-w-[1100px] flex-col items-center pt-[clamp(14px,5vh,64px)] text-center stack:pt-[clamp(8px,4.6svh,56px)] short:pt-1">
          <p data-edit="play.1" data-split="line" className="eyebrow mb-4 text-mustard stack:mb-3 short:hidden">
            Play & save · 30 seconds
          </p>
          <h1
            data-edit="play.2"
            data-split="head"
            className="font-display text-[clamp(84px,min(12vw,20vh),210px)] leading-[.84] uppercase stack:text-[clamp(60px,min(19vw,11svh),130px)] short:text-[16vh]"
          >
            Catch the{' '}
            <span className="whitespace-nowrap">
              coins<span className="text-mustard">.</span>
            </span>
          </h1>
          <p
            data-edit="play.3"
            data-split="body"
            className="mt-5 max-w-[520px] font-sans text-[clamp(16px,1.3vw,20px)] leading-[1.45] text-paper stack:mt-3 stack:max-w-[330px] short:hidden max-sm:[@media(max-height:640px)]:hidden"
            data-veg-html="Slide the box, catch the coins, dodge the burnt aloo patties. More points, bigger discount on your next order."
          >
            Slide the box, catch the coins, dodge the burnt patties. More points, bigger discount on your next order.
          </p>
          <div data-reveal="" className="mt-[clamp(20px,3.4vh,34px)] short:mt-3">
            <button
              type="button"
              className="js-start js-start-main group pointer-events-auto relative isolate inline-flex h-[clamp(76px,8.6vh,98px)] items-center gap-4 rounded-full bg-mustard pr-10 pl-3 font-sans text-[clamp(21px,2.4vh,27px)] font-bold tracking-[.05em] whitespace-nowrap text-ink uppercase shadow-[0_26px_50px_-16px_rgba(20,17,16,.7)] transition-[transform,background-color] duration-500 ease-expo hover:-translate-y-1 hover:scale-[1.03] hover:bg-paper focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-paper active:translate-y-0 active:scale-[.97] stack:h-[68px] stack:gap-3 stack:pr-8 stack:text-[20px] short:h-[54px] short:text-[17px]"
            >
              <i
                className="start-halo absolute inset-0 -z-1 rounded-full border-[3px] border-mustard"
                aria-hidden="true"
              />
              <i
                className="start-halo start-halo-2 absolute inset-0 -z-1 rounded-full border-[3px] border-mustard"
                aria-hidden="true"
              />
              <span className="grid size-[clamp(54px,6.2vh,74px)] shrink-0 place-items-center rounded-full bg-ink text-mustard transition-transform duration-500 ease-expo group-hover:scale-110 stack:size-[48px] short:size-[38px]">
                <Icon name="play_arrow-fill" className="size-9 stack:size-8 short:size-6" />
              </span>
              Start the game
            </button>
          </div>
        </div>
        <div className="js-info mt-auto flex items-stretch justify-between gap-8 stack:flex-col stack:items-center stack:gap-2">
          <section
            className="pointer-events-auto rounded-[26px] bg-[#97170f] p-5 shadow-[0_24px_50px_-26px_rgba(20,17,16,.8)] stack:flex stack:w-full stack:max-w-[460px] stack:flex-row stack:items-center stack:justify-between stack:gap-2 stack:rounded-[20px] stack:px-4 stack:py-3 max-[370px]:px-3 short:rounded-[18px] short:p-3"
            aria-labelledby="play-points"
            data-reveal=""
          >
            <h2
              id="play-points"
              className="flex items-center gap-2 font-sans text-[15px] font-semibold tracking-[.06em] uppercase stack:shrink-0 stack:text-[13px]"
            >
              <Icon name="stars-fill" className="size-6 text-mustard stack:size-5 max-[370px]:hidden" />
              Points
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-7 gap-y-3 stack:mt-0 stack:flex stack:gap-[clamp(6px,3vw,16px)] short:mt-2 short:gap-x-4 short:gap-y-1.5">
              {COINS.map((coin) => (
                <li key={coin.points} className="flex items-center gap-3 stack:gap-1 short:gap-1.5">
                  <svg
                    viewBox="0 0 40 40"
                    className="size-10 stack:size-[24px] short:size-7 shrink-0"
                    aria-hidden="true"
                  >
                    <circle cx="20" cy="20" r="17" fill={coin.fill} stroke={coin.stroke} strokeWidth="3" />
                    <circle cx="20" cy="20" r="11.5" fill="none" stroke={coin.stroke} strokeWidth="1.6" />
                    <text
                      x="20"
                      y="26.5"
                      textAnchor="middle"
                      fontFamily="Bowlby One SC"
                      fontSize="17"
                      fill={coin.stroke}
                    >
                      B
                    </text>
                  </svg>
                  <span className="leading-none">
                    <b className="block font-display text-[32px] leading-[.85] font-normal stack:text-[24px] short:text-[22px]">
                      {coin.points}
                    </b>
                    <span className="mt-1 block font-sans text-[13px] leading-none opacity-80 stack:sr-only short:sr-only">
                      {coin.name}
                    </span>
                  </span>
                </li>
              ))}
              <li className="flex items-center gap-3 stack:gap-1 short:gap-1.5">
                <svg viewBox="0 0 40 40" className="size-10 stack:size-[24px] short:size-7 shrink-0" aria-hidden="true">
                  <ellipse cx="20" cy="21" rx="17" ry="11" fill="#1b1311" />
                  <path
                    d="M9 19l5 2 3-3M22 15l4 4 5-1M14 26l6-1 4 2"
                    fill="none"
                    stroke="#ff5a1a"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="leading-none">
                  <b className="block font-display text-[32px] leading-[.85] font-normal stack:text-[24px] short:text-[22px]">
                    −3
                  </b>
                  <span
                    className="mt-1 block font-sans text-[13px] leading-none opacity-80 stack:sr-only short:sr-only"
                    data-veg-html="Burnt aloo patty, dodge it"
                  >
                    Burnt patty, dodge it
                  </span>
                </span>
              </li>
            </ul>
          </section>
          <section
            className="pointer-events-auto rounded-[26px] bg-[#97170f] p-5 shadow-[0_24px_50px_-26px_rgba(20,17,16,.8)] stack:flex stack:w-full stack:max-w-[460px] stack:flex-row stack:items-center stack:justify-between stack:gap-2 stack:rounded-[20px] stack:px-4 stack:py-3 max-[370px]:px-3 short:rounded-[18px] short:p-3 flex w-[min(370px,29vw)] flex-col short:w-auto"
            aria-labelledby="play-discount"
            data-reveal=""
          >
            <h2
              id="play-discount"
              className="flex items-center gap-2 font-sans text-[15px] font-semibold tracking-[.06em] uppercase stack:shrink-0 stack:text-[13px]"
            >
              <Icon name="sell-fill" className="size-6 text-mustard stack:size-5 max-[370px]:hidden" />
              Discount
            </h2>
            <ul className="mt-4 flex flex-1 items-stretch gap-2.5 stack:mt-0 stack:flex-none stack:gap-[clamp(7px,3.4vw,18px)] short:mt-2 short:gap-1.5">
              {REWARDS.map((reward) => (
                <li
                  key={reward.percent}
                  className="flex-1 rounded-2xl bg-ink/30 px-3 py-3 short:px-2.5 short:py-2 text-center stack:flex stack:flex-none stack:items-baseline stack:gap-1.5 stack:bg-transparent stack:p-0"
                >
                  <b className="block font-display text-[42px] leading-[.85] font-normal text-mustard stack:text-[24px] short:text-[26px]">
                    {reward.percent}
                  </b>
                  <span className="mt-1.5 block font-sans text-[13px] leading-none whitespace-nowrap opacity-85 stack:mt-0">
                    <span className="stack:sr-only">{reward.points}</span>
                    <span className="hidden stack:inline" aria-hidden="true">
                      {reward.short}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {/* playing */}
      <div
        className="js-screen-hud pointer-events-none absolute inset-x-0 top-0 z-[5] flex items-start justify-between px-pad pt-[clamp(84px,12vh,120px)] max-[480px]:pt-[126px] short:pt-[58px]"
        aria-hidden="true"
      >
        <div>
          <span className="block font-mono text-[11px] tracking-[.16em] uppercase opacity-80">Points</span>
          <span className="js-score block origin-left font-display text-[clamp(64px,7vw,110px)] leading-[.85] tabular-nums">
            0
          </span>
        </div>
        <div className="relative grid size-[clamp(78px,8vw,112px)] place-items-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
            <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
            <circle
              className="js-ring"
              cx="18"
              cy="18"
              r="16"
              fill="none"
              stroke="#f2b32a"
              strokeWidth="2.5"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset="0"
            />
          </svg>
          <span className="js-time font-display text-[clamp(34px,3.4vw,52px)] leading-none tabular-nums">30</span>
        </div>
        <div className="text-right lg:mr-14">
          <span className="block font-mono text-[11px] tracking-[.16em] uppercase opacity-80">Discount</span>
          <span className="js-tier block font-display text-[clamp(48px,5vw,80px)] leading-[.85] text-mustard">5%</span>
          <span className="js-next mt-1 block font-mono text-[10.5px] tracking-[.1em] uppercase opacity-80">
            10% off at 10
          </span>
          <span className="mt-2 ml-auto block h-1 w-[clamp(90px,10vw,150px)] overflow-hidden rounded-full bg-paper/25">
            <i className="js-meter block h-full origin-left scale-x-0 bg-mustard transition-transform duration-300" />
          </span>
        </div>
        <span className="js-count absolute top-[42vh] left-1/2 -translate-x-1/2 font-display text-[clamp(120px,18vw,260px)] leading-none text-paper opacity-0 [text-shadow:0_12px_40px_rgba(0,0,0,.3)]" />
      </div>
      {/* reward: the HTML ticket takes the place of the 3D ticket that rose out of the box */}
      <div className="js-reveal pointer-events-none absolute inset-0 z-[7] hidden" aria-hidden="true">
        {' '}
        <div
          className="js-card pointer-events-auto absolute origin-bottom drop-shadow-[0_24px_40px_rgba(20,17,16,.45)]"
          role="group"
          aria-label="Your discount ticket"
        />{' '}
        <div className="js-after pointer-events-auto absolute inset-x-0 flex flex-col items-center gap-3 px-4">
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/menu" data-order="classic" className="btn-paper">
              Order now
              <Icon name="arrow_forward" />
            </Link>
            <button className="js-start btn-ink">Play again</button>
          </div>
          <p
            className="js-toast empty:hidden rounded-full bg-ink px-4 py-2 font-mono text-[12px] tracking-[.06em] text-paper opacity-0"
            role="status"
          />
        </div>{' '}
      </div>
      {/* sound on / off (remembered) */}
      <button
        className="js-sound group absolute top-[clamp(78px,11vh,104px)] right-pad z-[8] grid size-11 place-items-center rounded-full border-2 border-paper/60 text-paper transition-colors hover:bg-paper hover:text-ketchup max-[480px]:top-[72px]"
        data-on="true"
        aria-pressed="true"
        aria-label="Sound on — turn off"
      >
        <Icon name="volume_up" className="size-6 group-data-[on=false]:hidden" />
        <Icon name="volume_off" className="hidden size-6 group-data-[on=false]:block" />
      </button>
      <p className="js-live sr-only" aria-live="polite" />
    </section>
  );
}
