import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Info } from "@/components/icons";
import { ArchLogoTile } from "@/components/ui";
import { startSignIn } from "@/lib/auth";
import { LoginError } from "./LoginError";
import { NextField } from "./NextField";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[110px] brand-gradient"
      />
      <div className="relative w-full max-w-[400px]">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft size={14} /> Back to home
        </Link>

        <div className="rounded-[14px] border border-app-border bg-app-surface p-7 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <ArchLogoTile size={40} radius={10} className="brand-glow" />
            <h1 className="mt-4 text-[20px] font-semibold tracking-tight">
              Sign in to ArchLink
            </h1>
            <p className="mt-1.5 text-[14px] text-text-secondary">
              Free account · unlimited links and full analytics
            </p>
          </div>

          <form action={startSignIn} className="mt-6">
            <Suspense
              fallback={<input type="hidden" name="next" value="/dashboard" />}
            >
              <NextField />
            </Suspense>
            <button
              type="submit"
              className="flex h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[8px] border border-black/10 bg-white px-4 text-[14px] font-medium text-[#09090B] shadow-xs transition-all hover:bg-neutral-100 active:scale-[0.99]"
            >
              <GoogleLogo />
              <span>Continue with Google</span>
            </button>
          </form>

          <Suspense fallback={null}>
            <LoginError />
          </Suspense>

          <p className="mt-4 flex items-start gap-2 rounded-[8px] border border-app-border bg-app-surface-secondary/60 px-3 py-2 text-[12px] text-text-secondary">
            <Info size={14} strokeWidth={1.75} className="mt-px shrink-0" />
            ArchLink only receives your name, email and photo from Google —
            never your password.
          </p>
          <p className="mt-3 text-center text-[12px] text-text-secondary">
            By continuing you agree to the{" "}
            <Link href="/terms" className="text-accent hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-accent hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <p className="mt-5 text-center text-[13px] text-text-secondary">
          Just need a quick link?{" "}
          <Link
            href="/#shorten"
            className="font-medium text-accent hover:underline"
          >
            Shorten without signing in
          </Link>
        </p>
      </div>
    </div>
  );
}
