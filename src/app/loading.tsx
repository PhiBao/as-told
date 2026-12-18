import { SiteHeader } from "@/components/SiteHeader";

export default function LoadingPage() {
  return (
    <>
      <SiteHeader signedInEmail={null} />
      <main id="content" className="wrap" style={{ paddingTop: 80, paddingBottom: 48 }}>
        <div style={{ textAlign: "center" }} role="status">
          <p className="eyebrow">Setting the table…</p>
          <p className="display" style={{ fontSize: 28, marginTop: 12 }}>
            Waking the kitchen…
          </p>
        </div>
      </main>
    </>
  );
}
