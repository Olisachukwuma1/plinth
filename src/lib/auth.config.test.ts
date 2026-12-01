import { describe, expect, it } from "vitest";
import { authConfig } from "@/lib/auth.config";

// The middleware gate. Server code re-checks everything again, so this is only the first fence.
type AuthorizedArgs = Parameters<NonNullable<typeof authConfig.callbacks.authorized>>[0];
const run = (path: string, role?: string) =>
  authConfig.callbacks.authorized({
    auth: role ? { user: { id: "u1", role } } : null,
    request: { nextUrl: new URL(`http://localhost${path}`) },
  } as unknown as AuthorizedArgs);

describe("middleware gate for /admin", () => {
  it("lets admins and the demo user through", () => {
    expect(run("/admin", "admin")).toBe(true);
    expect(run("/admin/products", "demo")).toBe(true);
  });

  it("sends a signed-out visitor to log in", () => {
    expect(run("/admin")).toBe(false);
  });

  it("redirects a customer home", () => {
    const result = run("/admin", "user");
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).headers.get("location")).toBe("http://localhost/");
  });
});

describe("middleware gate for other routes", () => {
  it("protects /account and leaves public pages open", () => {
    expect(run("/account/orders")).toBe(false);
    expect(run("/account/orders", "user")).toBe(true);
    expect(run("/shop")).toBe(true);
  });
});
