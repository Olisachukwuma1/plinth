import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SITE_NAME } from "@/lib/site";
import { CartButton } from "./cart-button";
import { MobileNav } from "./mobile-nav";
import { NAV_LINKS } from "./nav-links";
import { UserMenu } from "./user-menu";

export function Navbar() {
  return (
    <header className="bg-background/80 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex h-(--navbar-height) max-w-(--container-max) items-center justify-between gap-2 px-(--space-gutter)">
        <div className="flex min-w-0 items-center gap-1 sm:gap-8">
          <MobileNav />
          <Link href="/" className="font-heading truncate text-xl font-semibold tracking-tight">
            {SITE_NAME}
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 text-sm sm:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <ThemeToggle />
          <UserMenu />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
