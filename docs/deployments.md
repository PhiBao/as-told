# Deployments

Fact. Dated entries use exact CLI output. Take URLs from CLI output only, never templates.

## App

- App name: `as-told`
- App ARN: `arn:aws:amplifygen3:us-east-1:381492277789:app/as-told`
- Created: 2026-12-16T13:09:30Z via `aws amplifygen3 create --name as-told` (AWS Agent Toolkit Amplify skill installed in T02)
- Region: `us-east-1`
- Plan: default Amplify Gen 3 **Basic ($0/mo)**. No Pro/Pro Plus upgrade was performed or will be performed (hackathon free-tier rule). Basic resources pause at allowance instead of billing.
- Environments: `preview` (default) and `production` created by the CLI.

## 2026-12-16 — first preview deploy (T03)

Command: `aws amplifygen3 deploy` (preview default; local `npm run build` passed first, per skill guidance).

```text
DeploymentID 92w6178ntg created in Environment preview!
  Visit:    https://preview-bqg6--as-told.amplify.app
  Monitor:  https://us-east-1.console.aws.amazon.com/amplifygen3/apps/as-told/deployments/preview/92w6178ntg
  ✓ Built in 14s / ✓ Deployed in 18s / ✓ Deployment succeeded! (35s)
✓ https://preview-bqg6--as-told.amplify.app answers 200 after 3s
```

Verification: `curl` to the preview URL returned HTTP 200; `aws amplifygen3 app get --app as-told` shows environments preview=`https://preview-bqg6--as-told.amplify.app`, production=`-` (no production deployment yet). Default environment role `Amplify-as-told-preview-role-5f7f35f8` in `SCOPED` mode (replaced by the least-privilege role in T06).

`amplify.jsonc` (committed) sets `deploy.install = "npm ci"`, `deploy.build = "npx @aws-amplifygen3/adapter-nextjs"`, `deploy.output_directory = ".amplify"`. The CLI suggested installing `@aws-amplifygen3/adapter-nextjs` locally; per the Amplify skill's Next.js adapter table the adapter is invoked via `npx` and needs no local install, so no dependency was added.

## 2026-12-18 — production deploy (T20, first)

Command: `aws amplifygen3 deploy --env production` (after connecting the S3 integration to production, setting production env vars incl. Nebius secrets, and attaching `as-told-env-role` in full mode — see `docs/aws-setup.md`).

```text
DeploymentID q1dph8gurs created in Environment production!
  Visit:    https://as-told.amplify.app
  Monitor:  https://us-east-1.console.aws.amazon.com/amplifygen3/apps/as-told/deployments/production/q1dph8gurs
  ✓ Deployment succeeded! (1m 07s)
✓ Backend READY on branch production: 2 migrations applied; /health answers 200 after 2s
✓ https://as-told.amplify.app answers 200 after 6s
```

S3 CORS was then updated to include `https://as-told.amplify.app` alongside the preview origin and localhost. Production demo seeded 2026-12-19 through the real API flow (owner sign-in → create → presigned PUT → process → status polls to ready; flagged `is_demo=true, owner_id=null`), gap loop closed via `/kitchen/demo`. Evidence: `proof/production-ingestion-trace.json`, `proof/gap-loop-production.json`. Plan remains Amplify **Basic** ($0/mo); no upgrade performed.
