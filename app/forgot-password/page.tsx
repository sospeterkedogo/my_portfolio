"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const redirectTo = new URL("/auth/confirm", window.location.origin);
      redirectTo.searchParams.set("next", "/reset-password");

      const { error: requestError } = await createClient().auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: redirectTo.toString() }
      );

      if (requestError) {
        setError("Unable to send a reset email. Please try again.");
        return;
      }

      setSent(true);
    } catch {
      setError("Unable to send a reset email. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#e0e0e0] text-neutral-900 p-6">
      <div className="w-full max-w-sm mb-12 text-center md:text-left">
        <p className="font-mono text-xs uppercase tracking-widest text-neutral-500 mb-4">
          /System/Auth
        </p>
        <h1 className="text-4xl font-black uppercase tracking-tighter mb-2">
          Reset Access
        </h1>
        <p className="font-mono text-xs text-neutral-500 uppercase tracking-wide">
          Request a password reset link
        </p>
      </div>

      <div className="w-full max-w-sm">
        {sent ? (
          <div
            role="status"
            className="border border-neutral-300 bg-white/50 p-4 font-mono text-sm"
          >
            If an account exists for that email, a reset link has been sent.
            Check your inbox.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {error && (
              <p role="alert" className="bg-red-600 text-white p-4 text-sm font-bold">
                {error}
              </p>
            )}

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-bold uppercase tracking-widest mb-2 text-neutral-500"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full bg-transparent border-b-2 border-neutral-300 py-3 text-lg font-mono focus:border-black focus:outline-none rounded-none"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full bg-neutral-900 text-white h-14 font-bold uppercase tracking-widest hover:bg-blue-600 transition-all disabled:opacity-50"
            >
              {pending ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}

        <div className="mt-8">
          <Link
            href="/login"
            className="font-mono text-xs text-neutral-500 hover:text-black uppercase tracking-widest transition-colors"
          >
            ← Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
