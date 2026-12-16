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
