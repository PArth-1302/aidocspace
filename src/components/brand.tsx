import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="7" className="fill-primary" />
      <path d="M10 7h8.5L23 11.5V25H10z" className="fill-primary-foreground" />
      <path
        d="M13 15h7M13 18.5h7M13 22h4.5"
        className="stroke-primary"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark />
      <span className="font-serif text-xl font-semibold tracking-tight">DocSpace</span>
    </span>
  );
}
