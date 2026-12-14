import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionCookie } from "@/lib/session-token";

/**
 * First line of defence (optimistic, no DB):
 *  - /account, /wishlist, /cart, /checkout, /orders/**  → must be signed in, else redirect to /login?redirect=…
 *  - /admin/**                     → must carry a validly-signed admin session, else redirect / 403
 *  - /api/admin/**                 → 401/403 JSON
 * Every page, server action and route handler re-checks against Postgres (src/lib/auth.ts).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySessionCookie(request.cookies.get(SESSION_COOKIE)?.value);
  const isApi = pathname.startsWith("/api/");
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin");

  if (!session) {
    if (isApi) return NextResponse.json({ error: "Log in to continue." }, { status: 401 });
    const login = new URL("/login", request.url);
    login.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if (isAdminArea && session.role !== "admin") {
    if (isApi) return NextResponse.json({ error: "Admins only." }, { status: 403 });
    // Render the 403 page in place so the URL stays put and the status is honest.
    return NextResponse.rewrite(new URL("/forbidden", request.url), { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/wishlist", "/cart", "/checkout/:path*", "/orders/:path*", "/admin/:path*", "/api/admin/:path*"],
};
