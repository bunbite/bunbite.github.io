import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

/** Log in. The 3D burger watches and closes its bun on the password (engine/pages/auth.js). */
export default function LoginSection() {
  return (
    <section
      className="auth-hero relative min-h-svh bg-paper px-pad pt-[clamp(84px,12vh,120px)] pb-[clamp(30px,6vh,64px)] text-ink lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:gap-[clamp(28px,4vw,80px)]"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <div className="relative h-[min(46svh,440px)] min-h-[300px] max-sm:h-[260px] max-sm:min-h-0 lg:h-auto lg:min-h-[560px]">
        <div className="absolute inset-0 z-[1] overflow-hidden rounded-[32px] bg-ketchup" aria-hidden="true">
          <div className="sunburst absolute -inset-[40%] opacity-[.08]" />
        </div>
        <div className="js-burger pointer-events-none absolute inset-0 z-[3]" aria-hidden="true" />
        <div className="relative z-[4] p-[clamp(22px,3vw,40px)] text-paper">
          <p data-edit="login.1" data-split="line" className="eyebrow text-mustard">
            Members · Log in
          </p>
          <h1
            data-edit="login.2"
            data-split="head"
            className="font-display text-[clamp(56px,min(6.4vw,11vh),120px)] leading-[.84] uppercase stack:text-[clamp(48px,13vw,84px)]"
          >
            Welcome{' '}
            <span className="whitespace-nowrap">
              back<span className="text-mustard">.</span>
            </span>
          </h1>
          <p
            data-edit="login.3"
            data-split="body"
            className="mt-3 max-w-[30ch] font-sans text-[16px] leading-snug text-paper/85 stack:hidden"
          >
            Your saved orders, rewards and codes are right where you left them.
          </p>
        </div>
        <span
          className="js-note pointer-events-none absolute right-[8%] bottom-[18%] z-[4] grid size-[104px] place-items-center rounded-full bg-mustard text-center font-marker text-[19px] leading-[.95] text-ink opacity-0 shadow-[0_10px_26px_-8px_rgba(0,0,0,.45)]"
          aria-hidden="true"
        />
      </div>
      <div className="auth-form mx-auto mt-10 max-sm:mt-7 flex w-full max-w-[500px] flex-col justify-center lg:mt-0">
        <div
          className="js-session mb-6 flex items-center justify-between gap-3 rounded-2xl bg-pickle px-5 py-4 text-paper"
          hidden
        >
          <span className="font-sans text-[15px]">
            Signed in as <b className="js-session-name" />
          </span>
          <button
            type="button"
            className="js-logout rounded-full bg-paper px-4 py-2 font-sans text-[12px] font-semibold tracking-[.06em] text-ink uppercase hover:bg-mustard"
          >
            Log out
          </button>
        </div>
        <h2 className="font-display text-[clamp(44px,4vw,64px)] leading-[.9] uppercase">Log in</h2>
        <p className="mt-2 mb-7 max-w-[42ch] font-sans text-[16px] leading-snug text-ink/70">
          Good to see you again. Your burger is watching — it promises not to peek at your password.
        </p>
        <form className="js-login grid gap-1" noValidate>
          <div>
            <label htmlFor="f-email" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Email
            </label>
            <input
              id="f-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup"
              aria-describedby="err-email"
              required
            />
            <p id="err-email" className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup" aria-live="polite" />
          </div>
          <div>
            <label htmlFor="f-password" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Password
            </label>
            <div className="relative">
              <input
                id="f-password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup pr-14"
                aria-describedby="err-password"
                required
              />
              <button
                type="button"
                className="js-eye absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink/70 hover:bg-ink/10 hover:text-ink"
                aria-label="Show password"
                aria-pressed="false"
              >
                <Icon name="visibility" className="size-5 group-aria-pressed:hidden" />
                <Icon name="visibility_off" className="hidden size-5 group-aria-pressed:block" />
              </button>
            </div>
            <p
              id="err-password"
              className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup"
              aria-live="polite"
            />
          </div>
          <div className="-mt-1 mb-4 flex items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-3 font-sans text-[15px]">
              <input type="checkbox" name="remember" className="peer sr-only" defaultChecked />
              <span className="grid size-6 place-items-center rounded-md border-2 border-ink/30 transition-colors peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:ring-4 peer-focus-visible:ring-ink/20">
                <Icon name="check" className="size-5 text-paper" />
              </span>
              Remember me
            </label>
            <a
              href="#forgot"
              className="js-forgot-open font-sans text-[15px] font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup"
            >
              Forgot password?
            </a>
          </div>
          <button type="submit" className="btn-red h-14 w-full justify-center text-[16px] disabled:opacity-70">
            <span>Log in</span>
            <Icon name="arrow_forward" />
          </button>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-ink/20 px-4 py-3 font-mono text-[11.5px] leading-snug tracking-[.04em]">
            <span>
              Demo account
              <br />
              <b>demo@bunbite.example</b> · <b>Bunbite@123</b>
            </span>
            <button
              type="button"
              className="js-demo-fill shrink-0 rounded-full bg-ink px-3 py-2 font-sans text-[12px] font-semibold tracking-[.06em] text-paper uppercase hover:bg-ketchup"
            >
              Fill in
            </button>
          </div>
        </form>
        <div className="js-forgot mt-4 rounded-2xl bg-ink/[.05] p-5" hidden>
          {' '}
          <form className="grid gap-3" noValidate>
            <div className="flex items-center justify-between">
              <b className="font-sans text-[16px] font-semibold uppercase tracking-[.04em]">Reset your password</b>
              <button
                type="button"
                className="js-forgot-close grid size-8 place-items-center rounded-full hover:bg-ink/10"
                aria-label="Close"
              >
                <Icon name="close" className="size-[18px]" />
              </button>
            </div>
            <label htmlFor="f-femail" className="sr-only">
              Email for the reset link
            </label>
            <div className="flex gap-2 max-[420px]:flex-col">
              <input
                id="f-femail"
                name="femail"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup flex-1"
              />
              <button className="btn-ink h-auto min-h-12 shrink-0 justify-center px-5 text-[13px]">Send link</button>
            </div>
            <p className="js-forgot-msg mt-2 font-sans text-[13px]" aria-live="polite" />
          </form>{' '}
        </div>
        <p className="mt-6 font-sans text-[16px]">
          New to BUNBITE?{' '}
          <Link href="/signup" className="font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
