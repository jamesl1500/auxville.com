import Link from "next/link";
import { LandingDemo } from "@/components/landing-demo";

export default function LandingPage() {
  return (
    <div className="shell grid items-start gap-10 py-10 lg:grid-cols-[1fr_1.15fr] lg:py-14">
      <div className="lg:sticky lg:top-10">
        <h1 className="font-bubble text-[clamp(2.75rem,7vw,4.75rem)] leading-[0.95] text-royal">
          Everybody gets the aux.
        </h1>
        <AuxCord />
        <p className="max-w-md text-xl leading-snug">
          Auxville is a neighborhood for young Black and brown creatives, and everybody who pulls up
          with love. Build a crib, paint it your way, and play your music for the whole block.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href="/signup" className="btn px-6 text-lg">
            Get your crib
          </Link>
          <Link href="/neighbors" className="btn btn-quiet px-6 text-lg">
            Meet the neighbors
          </Link>
        </div>
      </div>
      <LandingDemo />
    </div>
  );
}

function AuxCord() {
  return (
    <svg viewBox="0 0 420 90" className="my-4 w-full max-w-md" aria-hidden="true">
      <path
        d="M0 24c70 0 60 48 120 48s34-56 84-56 26 44 104 44"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect
        x="300"
        y="44"
        width="54"
        height="32"
        rx="7"
        fill="var(--marigold)"
        stroke="var(--ink)"
        strokeWidth="4"
      />
      <path
        d="M354 50h42l16 10-16 10h-42z"
        fill="#fff"
        stroke="var(--ink)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M368 50v20M382 50v20" stroke="var(--ink)" strokeWidth="4" />
    </svg>
  );
}
