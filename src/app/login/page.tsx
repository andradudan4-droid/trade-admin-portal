import Image from "next/image";
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16 bg-[#09090b]">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative w-16 h-16 rounded-full overflow-hidden border border-[#f1b844]/40 bg-black shadow-goldGlowSm mb-4">
            <Image src="/logo.png" alt="AU Decorating Logo" fill sizes="64px" className="object-cover" priority />
          </div>
          <p className="font-bold text-lg tracking-wider text-[#f4f4f7]">AU DECORATING</p>
          <p className="text-xs text-[#f1b844] font-medium tracking-wide mt-0.5">LIMITED · PORTSMOUTH</p>
          <p className="text-xs text-[#9494a6] mt-3">Sign in to the admin portal</p>
        </div>

        <form action={login} className="trade-card p-6 space-y-4">
          <input type="hidden" name="next" value={next ?? "/"} />

          <div>
            <label className="block text-xs text-[#9494a6] mb-1" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              autoFocus
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2.5 text-sm text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] transition-all"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9494a6] mb-1" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2.5 text-sm text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] transition-all"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] font-bold text-sm shadow-goldGlowSm transition-all"
          >
            Sign in
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-[#9494a6]">
          Access is restricted to authorised AU Decorating staff.
        </p>
      </div>
    </div>
  );
}
