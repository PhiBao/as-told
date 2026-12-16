import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <BrandMark size={24} />
        <span>As Told — her recipe, her voice, not a guess.</span>
        <nav aria-label="Footer">
          <Link href="/">Live demo</Link>
          <Link href="/create">Make yours</Link>
          {!signedIn ? <Link href="/signin">Sign in</Link> : null}
        </nav>
      </div>
    </footer>
  );
}
