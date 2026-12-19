/**
 * RLS isolation proof (preview by default).
 *
 * Runner env (never commit values):
 *   AS_TOLD_BACKEND_URL, AS_TOLD_PUBLISHABLE_KEY  (from `aws amplifygen3 deployment get`)
 *   AS_TOLD_TEST_PASSWORD                          (second test user, created via CLI)
 *   AS_TOLD_OWNER_PASSWORD                         (optional owner user)
 *   AS_TOLD_EXPECT_SLUG                            (optional private recipe slug owned by owner)
 *   AS_TOLD_BASE_URL                               (default preview URL)
 *
 * Prints PASS/FAIL lines with slugs/counts only — no emails, tokens, or passwords.
 */
import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "../src/lib/db.types";

const backendUrl = process.env.AS_TOLD_BACKEND_URL ?? "";
const publishableKey = process.env.AS_TOLD_PUBLISHABLE_KEY ?? "";
const baseUrl = (process.env.AS_TOLD_BASE_URL ?? "https://preview-bqg6--as-told.amplify.app").replace(/\/$/, "");
const testPassword = process.env.AS_TOLD_TEST_PASSWORD ?? "";
const ownerPassword = process.env.AS_TOLD_OWNER_PASSWORD ?? "";
const expectSlug = process.env.AS_TOLD_EXPECT_SLUG ?? "";
const testEmail = "as-told-rls2@example.com";
const ownerEmail = "as-told-test@example.com";

let failures = 0;
function check(name: string, pass: boolean, detail: string) {
  console.log(`${pass ? "PASS" : "FAIL"} ${name}: ${detail}`);
  if (!pass) failures++;
}

async function restGet(path: string): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${backendUrl}/rest/${path}`, {
    headers: { apikey: publishableKey, accept: "application/json" },
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function main(): Promise<number> {
  if (!backendUrl || !publishableKey) {
    console.log("FAIL config: AS_TOLD_BACKEND_URL / AS_TOLD_PUBLISHABLE_KEY missing");
    return 2;
  }

  // 1) Anonymous recipes: only demo rows.
  const recipesRes = await restGet("recipes?select=id,slug,is_demo&limit=50");
  const recipeRows = (recipesRes.body as { id: string; slug: string; is_demo: boolean }[] | null) ?? [];
  const demoIds = new Set(recipeRows.filter((r) => r.is_demo).map((r) => r.id));
  check(
    "anon recipes demo-only",
    recipesRes.status === 200 && recipeRows.every((r) => r.is_demo),
    `status=${recipesRes.status} rows=${recipeRows.length} slugs=${recipeRows.map((r) => r.slug).join(",") || "(none)"}`,
  );

  // 2) Anonymous passages: only demo-recipe passages.
  const passagesRes = await restGet("passages?select=id,recipe_id&limit=50");
  const passageRows = (passagesRes.body as { id: string; recipe_id: string }[] | null) ?? [];
  check(
    "anon passages demo-only",
    passagesRes.status === 200 && passageRows.every((p) => demoIds.has(p.recipe_id)),
    `status=${passagesRes.status} rows=${passageRows.length}`,
  );

  // 3) Private tables blocked for anon.
  for (const table of ["recipe_invites", "ask_events", "rate_limit_buckets"]) {
    const res = await restGet(`${table}?select=*&limit=1`);
    check(`anon ${table} blocked`, res.status >= 400, `status=${res.status}`);
  }

  // 4) Second authenticated user cannot see owner's private recipes.
  if (testPassword) {
    const client = createClient<Database>(backendUrl, publishableKey);
    const signIn = await client.auth.signIn.email({ email: testEmail, password: testPassword });
    if (signIn.error) {
      check("second user sign-in", false, `code=${signIn.error.code ?? "error"}`);
    } else {
      check("second user sign-in", true, "signed in");
      const { data, error } = await client.from("recipes").select("slug,is_demo");
      const rows = data ?? [];
      const seesPrivate = expectSlug ? rows.some((r) => r.slug === expectSlug && !r.is_demo) : false;
      check(
        "second user recipes demo-only",
        !error && rows.every((r) => r.is_demo) && !seesPrivate,
        `rows=${rows.length} slugs=${rows.map((r) => r.slug).join(",") || "(none)"}`,
      );
      const { data: pData, error: pError } = await client.from("passages").select("id,recipe_id").limit(50);
      const pRows = pData ?? [];
      check(
        "second user passages demo-only",
        !pError && pRows.every((p) => demoIds.has(p.recipe_id)),
        `rows=${pRows.length}`,
      );
    }
  } else {
    check("second user sign-in", false, "AS_TOLD_TEST_PASSWORD not set");
  }

  // 5) Owner sees own private recipe.
  if (ownerPassword && expectSlug) {
    const client = createClient<Database>(backendUrl, publishableKey);
    const signIn = await client.auth.signIn.email({ email: ownerEmail, password: ownerPassword });
    if (signIn.error) {
      check("owner sign-in", false, `code=${signIn.error.code ?? "error"}`);
    } else {
      const { data } = await client.from("recipes").select("slug,is_demo").eq("slug", expectSlug);
      check("owner sees own private recipe", (data ?? []).length === 1, `slug=${expectSlug}`);
    }
  }

  // 6) Unauthenticated API create is rejected.
  const createRes = await fetch(`${baseUrl}/api/recipes`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseUrl },
    body: JSON.stringify({ title: "RLS Probe", cookName: "Probe", consent: true }),
  });
  check("unauthenticated POST /api/recipes rejected", createRes.status === 401, `status=${createRes.status}`);

  console.log(failures === 0 ? "RLS CHECK: PASS" : `RLS CHECK: FAIL (${failures} failures)`);
  return failures === 0 ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error("RLS CHECK: ERROR", String(err).slice(0, 200));
    process.exit(2);
  });
