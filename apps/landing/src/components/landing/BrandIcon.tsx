import brandIconUrl from "@itineriaplan/brand/icon.svg?url";

export function BrandIcon({ className = "size-9" }: { className?: string }) {
  return (
    <span
      className={`inline-flex overflow-hidden rounded-full border border-ink/20 bg-surface ${className}`}
    >
      <img
        src={brandIconUrl}
        alt=""
        aria-hidden="true"
        className="size-full object-cover"
      />
    </span>
  );
}

export default BrandIcon;
