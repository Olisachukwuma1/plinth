import { SITE_NAME } from "@/lib/site";

export function Footer() {
  // A server component, so the year is worked out each time the page is rendered.
  const year = new Date().getFullYear();
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto max-w-(--container-max) px-(--space-gutter) py-8 text-center text-sm">
        {`© ${year} ${SITE_NAME}. Demo store, Stripe test mode, no real orders.`}
      </div>
    </footer>
  );
}
