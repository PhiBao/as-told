import Link from "next/link";
import { getCurrentUser } from "@/lib/auth-server";
import { BrandMark } from "./BrandMark";
import { SignOutButton } from "./SignOutButton";

export async function SiteHeader({
  signedInEmail,
}: {
  signedInEmail?: string | null;
}) {
  const email =
    signedInEmail !== undefined ? signedInEmail : (await getCurrentUser())?.email ?? null;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" href="/" aria-label="As Told — home">
          <BrandMark />
          <span className="brand-word">As Told</span>
          <span className="brand-desc">Her recipe. Her voice. Not a guess.</span>
        </Link>
        <nav className="header-actions" aria-label="Account">
          {email ? (
            <>
              <Link className="header-link" href="/recipes">
                My recipes
              </Link>
              <Link className="btn btn-primary" href="/create">
                Make yours
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link className="header-link" href="/signin">
                Sign in
              </Link>
              <Link className="btn btn-primary" href="/create">
                Make yours
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
