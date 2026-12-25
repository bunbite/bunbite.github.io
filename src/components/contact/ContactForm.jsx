import Icon from '@/components/ui/Icon';

const TOPICS = [
  { defaultChecked: true, value: 'General' },
  { value: 'Catering' },
  { value: 'Feedback' },
  { value: 'Careers' },
];

const FIELDS = [
  { id: 'c-name', errorId: 'err-name', name: 'name', label: 'Your name', placeholder: 'Riya Shah' },
  { id: 'c-email', errorId: 'err-email', name: 'email', type: 'email', label: 'Email', placeholder: 'you@example.com' },
];

/** The message form. */
export default function ContactForm() {
  return (
    <section
      id="write"
      data-block="contact.write"
      className="relative overflow-hidden bg-mustard px-pad py-[clamp(90px,14vh,150px)] max-sm:py-16 text-ink lg:grid lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-[clamp(32px,5vw,96px)]"
      data-bg="#f2b32a"
      data-theme="light"
    >
      <div className="halftone pointer-events-none absolute inset-0 z-0 text-ink opacity-[.07]" aria-hidden="true" />
      <div className="relative z-[3]">
        <p data-edit="contact.3" data-split="line" className="eyebrow">
          Write to us
        </p>
        <h2 data-edit="contact.4" data-split="head" className="t-sec">
          Say it{' '}
          <span className="whitespace-nowrap">
            fresh<span className="dot">.</span>
          </span>
        </h2>
        <p data-edit="contact.5" data-split="body" className="lede text-ink/80">
          Catering for the office, feedback on your last burger, or a job on the line — a real person reads every
          message and replies within a day.
        </p>
      </div>
      <div className="relative z-[3] mt-10 lg:mt-0">
        <form
          className="js-form rounded-[32px] bg-paper p-[clamp(22px,3vw,44px)] shadow-[0_30px_70px_-34px_rgba(20,17,16,.55)]"
          noValidate
        >
          <fieldset className="mb-6">
            <legend className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">What is it about?</legend>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((topic) => (
                <label key={topic.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="topic"
                    value={topic.value}
                    className="peer sr-only"
                    defaultChecked={topic.defaultChecked}
                  />
                  <span className="inline-flex h-11 items-center rounded-full border-2 border-ink/20 px-5 font-sans text-[14px] font-semibold tracking-[.05em] uppercase transition-colors duration-300 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-4 peer-focus-visible:ring-ink/20 hover:border-ink">
                    {topic.value}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-x-5 max-md:grid-cols-1">
            {FIELDS.map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  name={field.name}
                  autoComplete={field.name}
                  className="w-full rounded-2xl border-2 border-ink/15 bg-paper px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-ink/40 focus:border-ink focus:shadow-[0_0_0_4px_rgba(20,17,16,.12)] aria-[invalid=true]:border-ketchup"
                  placeholder={field.placeholder}
                  aria-describedby={field.errorId}
                  required
                  type={field.type}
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
            <label htmlFor="c-phone" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Phone <span className="opacity-60">(optional)</span>
            </label>
            <input
              id="c-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              className="w-full rounded-2xl border-2 border-ink/15 bg-paper px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-ink/40 focus:border-ink focus:shadow-[0_0_0_4px_rgba(20,17,16,.12)] aria-[invalid=true]:border-ketchup"
              placeholder="+1 (212) 555-0142"
              aria-describedby="err-phone"
            />
            <p id="err-phone" className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup" aria-live="polite" />
          </div>
          <div>
            <label htmlFor="c-msg" className="mb-2 block font-mono text-[11px] tracking-[.16em] uppercase">
              Message
            </label>
            <textarea
              id="c-msg"
              name="message"
              rows="5"
              className="w-full rounded-2xl border-2 border-ink/15 bg-paper px-5 py-3.5 font-sans text-[17px] text-ink outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-ink/40 focus:border-ink focus:shadow-[0_0_0_4px_rgba(20,17,16,.12)] aria-[invalid=true]:border-ketchup resize-y"
              placeholder="Tell us what's on your mind…"
              aria-describedby="err-message"
              required
            />
            <p
              id="err-message"
              className="mt-1.5 min-h-[1.2em] font-sans text-[13px] text-ketchup"
              aria-live="polite"
            />
          </div>
          <p id="err-form" className="min-h-[1.2em] font-sans text-[14px] text-ketchup" aria-live="polite" />
          <button type="submit" className="btn-ink mt-2 h-14 px-8 text-[16px] disabled:opacity-60">
            <span>Send message</span>
            <Icon name="arrow_forward" />
          </button>
        </form>
        <div
          className="js-sent hidden flex-col items-start rounded-[32px] bg-paper p-[clamp(22px,3vw,44px)] shadow-[0_30px_70px_-34px_rgba(20,17,16,.55)]"
          tabIndex="-1"
        >
          {' '}
          <span className="js-stamp grid size-[120px] place-items-center rounded-full border-[5px] border-ketchup font-display text-[44px] leading-none text-ketchup">
            SENT
          </span>{' '}
          <h3 className="mt-6 font-display text-[clamp(48px,5vw,80px)] leading-[.88] uppercase">
            Thanks, <span className="js-sent-name">friend</span>
            <span className="dot">.</span>
          </h3>{' '}
          <p className="mt-3 max-w-[44ch] font-sans text-[17px] leading-[1.5] text-ink/80">
            Your message is with the team. Reference <b className="js-ticket font-mono">BB-T0000</b> — we'll reply
            within a day.
          </p>{' '}
          <button className="js-again btn-line mt-6">Send another</button>{' '}
        </div>
      </div>
    </section>
  );
}
