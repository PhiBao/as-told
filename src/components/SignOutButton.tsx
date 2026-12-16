"use client";

import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/amplify-browser";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={async () => {
        try {
          await getBrowserClient().auth.signOut();
        } catch {
          // Session may already be gone; still leave the signed-in area.
        }
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
