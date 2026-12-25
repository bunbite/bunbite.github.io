/** Allergens of exactly the burger above, and a note for the kitchen. */
export default function InsideYourBurger() {
  return (
    <section
      id="inside"
      className="relative bg-paper px-pad py-[clamp(70px,11vh,120px)] text-ink max-sm:py-12"
      data-bg="#f4ecdd"
      data-theme="light"
    >
      <div className="grid grid-cols-[minmax(0,.9fr)_minmax(0,1fr)] gap-x-[clamp(32px,6vw,110px)] gap-y-8 max-lg:grid-cols-1">
        <div>
          <p className="js-what-name eyebrow" data-own-words="">
            The Classic, regular
          </p>
          <h2 data-edit="customize.3" data-split="head" className="t-sec text-[clamp(52px,6.4vw,112px)]">
            What’s{' '}
            <span className="whitespace-nowrap">
              in it<span className="dot">.</span>
            </span>
          </h2>
          <p data-edit="customize.4" data-split="body" className="lede text-ink/80">
            Tell us what you can’t eat and we check this burger for you. The kitchen sees it with your order.
          </p>
          <div className="js-what-pick" />
          <label className="mt-8 block max-w-[520px]">
            <span className="mb-2 block font-sans text-[17px] font-semibold">Note for the kitchen</span>
            <textarea
              className="js-build-note field min-h-[84px]"
              maxLength="160"
              placeholder="For example: extra crispy, sauces on the side"
            />
          </label>
        </div>
        <div className="grid content-start gap-4">
          <div className="js-warn-2 empty:hidden" />
          <div className="js-what-facts" />
        </div>
      </div>
    </section>
  );
}
