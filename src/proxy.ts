import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, isLocale, routing } from "@/i18n/routing";
import { guardAdmin } from "@/lib/supabase/proxy-session";

/**
 * Runs before every page request.
 *  - /admin/...  -> keep the staff login fresh; not logged in -> /admin/login
 *  - "/"         -> first-visit language chooser, unless a language was chosen (cookie)
 *                   -> then straight to /ta, /en or /hi.  "/?choose=1" shows the chooser again.
 *  - "/about"    -> redirected to "/<language>/about"
 * (Next.js 16 calls this file "proxy"; older versions called it "middleware".)
 */
export function proxy(request: NextRequest): NextResponse | Promise<NextResponse> {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return guardAdmin(request);

  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  const preferred = isLocale(cookie) ? cookie : null;

  if (pathname === "/") {
    if (preferred && !searchParams.has("choose")) {
      return NextResponse.redirect(new URL(`/${preferred}`, request.url));
    }
    return NextResponse.next();
  }

  const first = pathname.split("/")[1];
  if (!isLocale(first)) {
    const target = preferred ?? routing.defaultLocale;
    return NextResponse.redirect(new URL(`/${target}${pathname}`, request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip API routes, Next.js internals and files with an extension (images, fonts…)
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
