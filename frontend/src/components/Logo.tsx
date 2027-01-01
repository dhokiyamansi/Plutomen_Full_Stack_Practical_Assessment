export function Logo() {
  return (
    <div className="flex items-center gap-2.5 leading-tight font-bold">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
        <rect width="28" height="28" rx="6" className="fill-primary" />
        <path
          d="M7 14.5l4.5 4.5L21 9"
          fill="none"
          stroke="#fff"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Checklist Management
    </div>
  )
}
