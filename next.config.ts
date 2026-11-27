import type { NextConfig } from "next";

// Supabase project ref is embedded in its URL — pull it out once here so
// the CSP's connect-src can name the exact host instead of a wildcard.
const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "*.supabase.co";
  }
})();

const CSP = [
  "default-src 'self'",
  // Next.js ships small inline bootstrap scripts — 'unsafe-inline' is the
  // pragmatic baseline without a nonce/hash pipeline; no external script
  // hosts are allowed at all. 'unsafe-eval' is dev-only (webpack's dev-mode
  // bundle uses eval() for fast source maps) — never shipped to production.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : ""}`,
  // Tailwind's utility classes plus Google Fonts' own stylesheet.
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // Receipt photos and the logo come from Supabase Storage/next/image; data:
  // covers small inline previews (e.g. object URLs during upload).
  `img-src 'self' data: blob: https://${supabaseHost} https://images.unsplash.com https://au-decorating.com`,
  // Auth + data calls from the browser go straight to Supabase.
  `connect-src 'self' https://${supabaseHost}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // @react-pdf/renderer bundles its own React-19 reconciler internally, and
  // that reconciler hard-requires an exact canary build of `scheduler` it
  // ships nested in its own node_modules. Bundling it through webpack (the
  // default for anything imported into a Server Component/Route Handler
  // module graph) makes Next's own vendored `scheduler`/React shadow that
  // exact copy, silently handing the reconciler the wrong shape and
  // crashing PDF generation with an opaque "Cannot read properties of
  // undefined (reading 'S')" deep inside it. @react-pdf/renderer is
  // already on Next's own default serverExternalPackages allow-list for
  // exactly this reason — listing it explicitly here just makes sure that
  // holds regardless of version-specific auto-detection, so it's loaded by
  // Node directly instead of going through webpack at all.
  serverExternalPackages: ["@react-pdf/renderer"],
  // The ACTUAL, 100%-reproducible cause of every failed invoice send in
  // production (confirmed via Vercel's runtime logs): @react-pdf/renderer
  // uses `pdfkit` for its standard (built-in) fonts, and pdfkit loads each
  // one with a *computed* require path — the module ID isn't a static
  // string, it's built from a variable at runtime. Vercel's build-time file
  // tracer can only bundle files it can find via static analysis, so it
  // never sees these and leaves them out of the deployed function
  // entirely — it works locally (full node_modules on disk) and fails
  // every single time in prod with "Cannot find module
  // .../pdfkit/js/standard-fonts/Helvetica.cjs". Explicitly including them
  // here is the documented fix for this exact, well-known pdfkit/Vercel
  // interaction.
  outputFileTracingIncludes: {
    "/": ["./node_modules/pdfkit/js/**/*"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "au-decorating.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        // Applies to every route — this is customer financial/contact data,
        // not a marketing site, so lock it down by default.
        source: "/:path*",
        headers: [
          // Never let this be framed by another site (clickjacking).
          { key: "X-Frame-Options", value: "DENY" },
          // Stop browsers guessing content types on responses.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Don't leak full URLs (which can carry tokens/ids) to other origins.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Force HTTPS for a year once a browser has seen it once.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // No reason this app needs camera/mic/geolocation as a *browser* API —
          // photo capture goes through a normal <input type=file>.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Limits the blast radius of any injected-script scenario (the
          // main gap a Supabase RLS misconfiguration would otherwise have
          // nothing else backing it up against).
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ];
  },
};

export default nextConfig;
