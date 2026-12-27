"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const here = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className="flex min-h-10 items-center whitespace-nowrap rounded-full px-3 font-semibold hover:bg-white/15 aria-[current=page]:bg-white aria-[current=page]:text-royal"
    >
      {children}
    </Link>
  );
}
