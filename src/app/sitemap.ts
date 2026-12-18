import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/amplify-admin";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("host") ?? "preview-bqg6--as-told.amplify.app";
  const base = `${proto}://${host}`;
  const entries: MetadataRoute.Sitemap = [{ url: `${base}/`, lastModified: new Date() }];

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("recipes")
      .select("slug")
      .eq("is_demo", true)
      .eq("status", "ready")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (data?.slug) {
      entries.push({ url: `${base}/r/${data.slug}`, lastModified: new Date() });
    }
  } catch {
    // Root entry still served.
  }
  return entries;
}
