import Link from '@/components/ui/Link';
import Icon from '@/components/ui/Icon';

const FIELDS = [
  { id: 'f-email', errorId: 'err-email', type: 'email', label: 'Email', name: 'email', placeholder: 'you@example.com' },
  { id: 'f-phone', errorId: 'err-phone', type: 'tel', label: 'Phone', name: 'phone', placeholder: '+1 (212) 555-0142' },
];

/** Sign up. Every field adds a layer to the burger (engine/pages/auth.js). */
export default function SignupSection() {
  return (
    <section
      className="auth-hero relative min-h-svh bg-paper px-pad pt-[clamp(84px,12vh,120px)] pb-[clamp(30px,6vh,64px)] text-ink lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:gap-[clamp(28px,4vw,80px)]"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <div className="relative h-[min(46svh,440px)] min-h-[300px] max-sm:h-[260px] max-sm:min-h-0 lg:h-auto lg:min-h-[560px]">
        <div className="absolute inset-0 z-[1] overflow-hidden rounded-[32px] bg-pickle" aria-hidden="true">
          <div className="sunburst absolute -inset-[40%] opacity-[.08]" />
        </div>
        <div className="js-burger pointer-events-none absolute inset-0 z-[3]" aria-hidden="true" />
        <div className="relative z-[4] p-[clamp(22px,3vw,40px)] text-paper">
          <p data-edit="signup.1" data-split="line" className="eyebrow text-mustard">
            Members · Sign up
          </p>
          <h1
            data-edit="signup.2"
            data-split="head"
            className="font-display text-[clamp(56px,min(6.4vw,11vh),120px)] leading-[.84] uppercase stack:text-[clamp(48px,13vw,84px)]"
          >
            Join the{' '}
            <span className="whitespace-nowrap">
              stack<span className="text-mustard">.</span>
            </span>
          </h1>
          <p
            data-edit="signup.3"
            data-split="body"
            className="mt-3 max-w-[30ch] font-sans text-[16px] leading-snug text-paper/85 stack:hidden"
          >
            Every field you fill adds a layer. Finish the form, finish the burger.
          </p>
        </div>
        <span
          className="js-note pointer-events-none absolute right-[8%] bottom-[18%] z-[4] grid size-[104px] place-items-center rounded-full bg-mustard text-center font-marker text-[19px] leading-[.95] text-ink opacity-0 shadow-[0_10px_26px_-8px_rgba(0,0,0,.45)]"
          aria-hidden="true"
        />
        <div className="auth-count absolute bottom-[clamp(14px,2.4vw,28px)] left-[clamp(14px,2.4vw,28px)] z-[4] rounded-2xl bg-ink/75 px-4 py-3 text-paper backdrop-blur-sm">
          <span className="block font-mono text-[11px] tracking-[.16em] uppercase opacity-80">Layers stacked</span>
          <span className="js-count block font-display text-[40px] leading-none tabular-nums">2 / 9</span>
          <span className="mt-2 block h-1 w-36 overflow-hidden rounded-full bg-paper/25">
            <i className="js-count-bar block h-full origin-left scale-x-0 bg-mustard transition-transform duration-500" />
          </span>
        </div>
      </div>
      <div className="auth-form mx-auto mt-10 max-sm:mt-7 flex w-full max-w-[500px] flex-col justify-center lg:mt-0">
        <h2 className="font-display text-[clamp(44px,4vw,64px)] leading-[.9] uppercase">Create your account</h2>
        <p className="mt-2 mb-7 max-w-[42ch] font-sans text-[16px] leading-snug text-ink/70">
          Save your favourites, track every order and keep your game codes in one place.
        </p>
        <form className="js-signup grid gap-1" noValidate>
          <div>
            <label htmlFor="f-name" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Full name
            </label>
            <input
              id="f-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Riya Shah"
              className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup"
              aria-describedby="err-name"
              required
            />
            <p id="err-name" className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup" aria-live="polite" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 max-md:grid-cols-1">
            {FIELDS.map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  name={field.name}
                  type={field.type}
                  autoComplete={field.type}
                  placeholder={field.placeholder}
                  className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup"
                  aria-describedby={field.errorId}
                  required
                />
                <p
                  id={field.errorId}
                  className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup"
                  aria-live="polite"
                />
              </div>
            ))}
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
                autoComplete="new-password"
                placeholder="Create a password"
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
            <div className="mt-2 flex items-center gap-3">
              <span className="js-meter flex flex-1 gap-1.5">
                {Array.from({ length: 4 }, (_, i) => (
                  <i
                    key={i}
                    className="block h-1.5 flex-1 rounded-full bg-ink/12 transition-colors duration-300 data-[on=true]:data-[lvl=0]:bg-ketchup data-[on=true]:data-[lvl=1]:bg-ketchup data-[on=true]:data-[lvl=2]:bg-mustard data-[on=true]:data-[lvl=3]:bg-[#2f9e5b] data-[on=true]:data-[lvl=4]:bg-pickle"
                  />
                ))}
              </span>
              <span className="js-meter-label font-mono text-[11px] tracking-[.08em] uppercase opacity-70">
                8+ characters, mix it up
              </span>
            </div>
            <p
              id="err-password"
              className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup"
              aria-live="polite"
            />
          </div>
          <div>
            <label htmlFor="f-confirm" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Confirm password
            </label>
            <div className="relative">
              <input
                id="f-confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Type it again"
                className="w-full rounded-2xl border-2 border-ink/15 bg-paper-2/40 px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-ink/40 focus:border-ink focus:bg-paper focus:shadow-[0_0_0_4px_rgba(20,17,16,.1)] aria-[invalid=true]:border-ketchup pr-14"
                aria-describedby="err-confirm"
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
              id="err-confirm"
              className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup"
              aria-live="polite"
            />
          </div>
          <button type="submit" className="btn-red mt-1 h-14 w-full justify-center text-[16px] disabled:opacity-70">
            <span>Create account</span>
            <Icon name="arrow_forward" />
          </button>
        </form>
        <p className="mt-6 font-sans text-[16px]">
          Already stacked with us?{' '}
          <Link href="/login" className="font-semibold underline decoration-2 underline-offset-4 hover:text-ketchup">
            Log in
          </Link>
        </p>
      </div>
    </section>
  );
}
