/** One-off Ask API probe: npx tsx scripts/ask-once.ts --slug <slug> --question "<q>" */
async function main(): Promise<number> {
  const args = process.argv.slice(2);
  function arg(name: string): string | undefined {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  }
  const slug = arg("--slug");
  const question = arg("--question");
  const baseUrl = (process.env.AS_TOLD_BASE_URL ?? "https://preview-bqg6--as-told.amplify.app").replace(/\/$/, "");
  if (!slug || !question) {
    console.error('usage: ask-once.ts --slug <slug> --question "<q>"');
    return 2;
  }

  const res = await fetch(`${baseUrl}/api/recipes/${slug}/ask`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(process.env.AS_TOLD_COOKIE ? { cookie: process.env.AS_TOLD_COOKIE } : {}),
      ...(process.env.AS_TOLD_ORIGIN ? { origin: process.env.AS_TOLD_ORIGIN } : {}),
    },
    body: JSON.stringify({ question }),
  });
  const text = await res.text();
  console.log("HTTP", res.status);
  console.log(text.slice(0, 1200));
  return res.ok ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
