import { googleSignInAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

/** Renders nothing unless Google OAuth is configured. */
export function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  if (!process.env.AUTH_GOOGLE_ID) return null;
  return (
    <>
      <form action={googleSignInAction}>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Button type="submit" variant="outline" size="lg" className="h-10 w-full">
          Continue with Google
        </Button>
      </form>
      <div className="text-muted-foreground my-4 flex items-center gap-3 text-xs">
        <span className="bg-border h-px flex-1" />
        or
        <span className="bg-border h-px flex-1" />
      </div>
    </>
  );
}
