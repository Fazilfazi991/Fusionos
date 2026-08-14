import Link from "next/link";

import { loginAction } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <main className="grid min-h-screen place-items-center bg-[#07110f] px-6 text-[#eff8f3]">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d1a17] p-8 shadow-2xl">
        <Link href="/" className="font-mono text-xs tracking-[0.2em] text-[#b9f46b]">
          FUSION AI OS
        </Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-[#93a69e]">
          Email/password access for authorized organization members. Tenant creation is not public.
        </p>

        {error ? (
          <p className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {error === "no-organization"
              ? "Your account has no active organization access."
              : "The email or password was not accepted."}
          </p>
        ) : null}

        <form action={loginAction} className="mt-7 space-y-5">
          <label className="block text-sm">
            <span className="mb-2 block text-[#c9d7d1]">Email</span>
            <input name="email" type="email" required autoComplete="email" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-[#b9f46b]/60" />
          </label>
          <label className="block text-sm">
            <span className="mb-2 block text-[#c9d7d1]">Password</span>
            <input name="password" type="password" required minLength={10} autoComplete="current-password" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-[#b9f46b]/60" />
          </label>
          <button className="w-full rounded-xl bg-[#b9f46b] px-4 py-3 font-semibold text-[#07110f]">Continue</button>
        </form>
      </section>
    </main>
  );
}
