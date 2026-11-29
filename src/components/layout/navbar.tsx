import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { CartButton } from "./cart-button";
import { UserMenu } from "./user-menu";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  return (
    <header className="bg-background/80 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex h-(--navbar-height) max-w-(--container-max) items-center justify-between px-(--space-gutter)">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-heading text-xl font-semibold tracking-tight">
            {SITE_NAME}
          </Link>
          <nav aria-label="Main" className="flex items-center gap-6 text-sm">
            {links.map((l) => (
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
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <UserMenu />
          <CartButton />
        </div>
      </div>
    </header>
  );
}
