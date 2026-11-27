import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static, _next/image (Next.js internals)
     * - favicon.ico, manifest, icons
     * - any file under /public (matched here by common static extensions —
     *   images, fonts, etc). This isn't just cosmetic: next/image's local
     *   image optimizer fetches these via an internal, cookie-less request,
     *   so gating them behind login breaks every local <Image> (e.g. the
     *   logo) the moment its optimized-image cache is ever cleared.
     */
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf)$).*)",
  ],
};
