const DOTS = [
  { go: '0', current: 'true', label: 'Built in layers' },
  { go: '1', label: 'Sauced to start' },
  { go: '2', label: 'Seared with fire' },
  { go: '3', label: 'Fresh by design' },
  { go: '4', label: 'Stacked to finish' },
  { go: '5', label: 'Built to bite' },
];

/** Dots at the bottom: one per layer. */
export default function Pager() {
  return (
    <div
      className="pager fixed bottom-[34px] left-1/2 z-[15] flex -translate-x-1/2 items-center gap-2 text-(--ui-fg) stack:bottom-[30px]"
      aria-label="Sections"
    >
      {DOTS.map((dot) => (
        <button
          key={dot.go}
          className="pager-dot h-1.5 w-1.5 rounded-full bg-current opacity-35 transition-[width,opacity] duration-500 ease-expo aria-[current=true]:w-[26px] aria-[current=true]:opacity-100"
          data-go={dot.go}
          aria-label={dot.label}
          aria-current={dot.current}
        />
      ))}
    </div>
  );
}
