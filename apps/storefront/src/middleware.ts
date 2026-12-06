import { NextRequest, NextResponse } from "next/server";

/**
 * Industry-Standard Wildcard Subdomain Storefront Routing Middleware.
 *
 * Maps `https://<vendor-slug>.caterlog.store` (or `http://<vendor-slug>.localhost:3001`)
 * internally to `/<vendor-slug>` while keeping the clean branded subdomain URL in the browser.
 *
 * Root domain requests (`caterlog.store`, `www.caterlog.store`, `caterlog-storefront.vercel.app`,
 * `localhost:3001`) pass through normally to the Caterlog Storefront Portal Home or path routes.
 */
const RESERVED_SUBDOMAINS = new Set(["www", "app", "api", "admin", "dashboard", "storefront"]);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip Next.js internals, static assets, API routes, and order tracker
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/track") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const hostHeader = (req.headers.get("host") || "").toLowerCase();
  const hostname = hostHeader.split(":")[0] || "";

  let subdomain = "";
  if (hostname.endsWith(".localhost")) {
    subdomain = hostname.slice(0, -".localhost".length);
  } else if (
    hostname &&
    !hostname.endsWith(".vercel.app") &&
    hostname !== "localhost" &&
    hostname !== "127.0.0.1"
  ) {
    const parts = hostname.split(".");
    if (parts.length >= 3) {
      subdomain = parts[0] || "";
    }
  }

  if (subdomain && !RESERVED_SUBDOMAINS.has(subdomain)) {
    const url = req.nextUrl.clone();
    if (pathname === "/" || pathname === "") {
      url.pathname = `/${encodeURIComponent(subdomain)}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
