"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-stripe-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-stripe-purple flex items-center justify-center flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M7 1.5C4 1.5 1.5 4 1.5 7s2.5 5.5 5.5 5.5S12.5 10 12.5 7 10 1.5 7 1.5zM7 3a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm0 7.5c-2 0-3.7-1-4.7-2.5C2.4 6.5 4.6 5.5 7 5.5s4.6 1 4.7 2.5c-1 1.5-2.7 2.5-4.7 2.5z"
                fill="white"
              />
            </svg>
          </div>
          <span className="font-semibold text-stripe-dark text-sm">
            Donor Identity
          </span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          <NavLink href="/dashboard" active={pathname?.startsWith("/dashboard")}>
            Dashboard
          </NavLink>
          <NavLink href="/approvals" active={pathname?.startsWith("/approvals")}>
            Approvals
          </NavLink>
          <NavLink href="/onboarding" active={pathname?.startsWith("/onboarding")}>
            Onboarding
          </NavLink>
          <NavLink href="/admin" active={pathname?.startsWith("/admin")}>
            Admin
          </NavLink>
          <a
            href="https://github.com/tarun869/donor-identity-via-link"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 text-sm text-gray-500 hover:text-stripe-dark transition-colors"
          >
            GitHub
          </a>
        </div>
      </div>
    </nav>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        active
          ? "bg-stripe-light text-stripe-purple"
          : "text-gray-600 hover:text-stripe-dark hover:bg-stripe-light"
      }`}
    >
      {children}
    </Link>
  );
}
