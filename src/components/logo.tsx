export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
        {[
          [15, 6], [23, 10.5], [23, 19.5], [15, 24], [7, 19.5], [7, 10.5], [15, 15],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="4.2" className="fill-brand-500" opacity={i === 6 ? 0.55 : 1} />
        ))}
      </svg>
      <span className="text-lg font-semibold tracking-tight text-slate-900">Paripovic Medic</span>
    </div>
  );
}
