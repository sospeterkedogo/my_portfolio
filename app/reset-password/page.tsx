"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [sessionReady, setSessionReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    createClient()
      .auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        setHasSession(Boolean(data.session));
        if (sessionError) setError("Unable to validate the reset link. Request a new one.");
        setSessionReady(true);
      })
      .catch(() => {
        if (!active) return;
        setError("Unable to validate the reset link. Request a new one.");
        setSessionReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setPending(true);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) {
        setError("Unable to update the password. Request a fresh reset link and try again.");
        return;
      }
      setUpdated(true);
    } catch {
      setError("Unable to update the password. Request a fresh reset link and try again.");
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
          New Passcode
        </h1>
        <p className="font-mono text-xs text-neutral-500 uppercase tracking-wide">
          Choose a new password for your account
        </p>
      </div>

      <div className="w-full max-w-sm">
        {!sessionReady ? (
          <p role="status" className="font-mono text-sm text-neutral-500">
            Validating reset link...
          </p>
        ) : updated ? (
          <div role="status" className="border border-neutral-300 bg-white/50 p-4">
            <p className="font-mono text-sm mb-4">Your password has been updated.</p>
            <Link
              href="/admin"
              className="font-mono text-xs text-neutral-700 hover:text-blue-600 uppercase tracking-widest"
            >
              Continue to admin →
            </Link>
          </div>
        ) : !hasSession ? (
          <div className="border border-neutral-300 bg-white/50 p-4">
            <p role="alert" className="font-mono text-sm mb-4">
              {error ?? "This reset link is invalid or expired. Request a new one."}
            </p>
            <Link
              href="/forgot-password"
              className="font-mono text-xs text-neutral-700 hover:text-blue-600 uppercase tracking-widest"
            >
              Request another link →
            </Link>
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
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-widest mb-2 text-neutral-500"
              >
                New password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full bg-transparent border-b-2 border-neutral-300 py-3 text-lg font-mono focus:border-black focus:outline-none rounded-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-bold uppercase tracking-widest mb-2 text-neutral-500"
              >
                Confirm password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full bg-transparent border-b-2 border-neutral-300 py-3 text-lg font-mono focus:border-black focus:outline-none rounded-none"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full bg-neutral-900 text-white h-14 font-bold uppercase tracking-widest hover:bg-blue-600 transition-all disabled:opacity-50"
            >
              {pending ? "Updating..." : "Update password"}
            </button>
          </form>
        )}

        {sessionReady && hasSession && !updated && (
          <div className="mt-8">
            <Link
              href="/login"
              className="font-mono text-xs text-neutral-500 hover:text-black uppercase tracking-widest transition-colors"
            >
              ← Back to login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
