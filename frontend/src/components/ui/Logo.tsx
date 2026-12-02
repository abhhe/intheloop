import Link from "next/link";

interface LogoProps {
  href?: string;
  size?: "sm" | "md";
}

export function Logo({ href = "/", size = "md" }: LogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const textSize = size === "sm" ? "text-base" : "text-lg";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-lg"
      aria-label="CareerOS Home"
    >
      <span
        className={`${iconSize} inline-flex items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4 text-indigo-400"
          aria-hidden="true"
        >
          <path
            d="M4 17L10 11L14 15L20 7"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="7" r="2" fill="currentColor" />
        </svg>
      </span>
      <span className={textSize}>
        Career<span className="text-indigo-600">OS</span>
      </span>
    </Link>
  );
}
