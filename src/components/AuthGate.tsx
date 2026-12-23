"use client";

import { createAuthClient } from "better-auth/react";
import type { ReactNode } from "react";

const authClient = createAuthClient();

export default function AuthGate({ children }: { children: ReactNode }) {
  const { data, isPending } = authClient.useSession();
  if (isPending) return null;
  if (!data) {
    return (
      <main className="auth-screen">
        <h1>Sketchbook</h1>
        <p>Sign in with your company Google account.</p>
        <button className="primary-button" type="button" onClick={() => void authClient.signIn.social({ provider: "google" })}>
          Continue with Google
        </button>
      </main>
    );
  }
  return (
    <>
      {children}
      <button className="quiet-button auth-signout" type="button" title={data.user.email}
        onClick={() => void authClient.signOut().then(() => window.location.assign("/"))}>
        Sign out
      </button>
    </>
  );
}
