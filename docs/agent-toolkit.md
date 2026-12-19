# AWS Agent Toolkit + Amplify skill proof

Fact. This file records the mandatory hackathon requirement: "Install the AWS Agent Toolkit with the AWS Amplify skill and use it to build the application" (Terms §Submission Requirements). Commands were run during BUILD MODE on 2026-12-16 UTC. No credentials, tokens, or secret values are recorded here.

## Toolchain before → after

| Tool | Before (verified 2026-12-15) | After (this task) |
|---|---|---|
| Node.js | v22.14.0 | **v24.24.0** (official tarball, installed cleanly into `~/.local/node`; a clean directory reinstall was required because overwriting the previous Node 22 tree left stale npm internals) |
| npm | 10.9.2 | **11.21.3** (bundled with Node 24) |
| AWS CLI v2 | 2.36.16 (no `amplifygen3` command) | **2.44.1** (official installer, `aws/install -i ~/.aws-cli -b ~/.local/bin --update`) |
| Docker | 29.7.2 | 29.7.2 (unchanged) |

Verification commands and results:

```text
$ node --version      → v24.24.0
$ npm --version       → 11.21.3
$ aws --version       → aws-cli/2.44.1 ...
$ aws amplifygen3 help → lists create/deploy/local/db/... (command available)
$ aws amplifygen3 app list --output json → { "apps": [] }  (credentials valid; Gen 3 surface confirmed)
```

## Amplify skill installation

```text
$ aws agent-toolkit add-skill --skill-name aws-amplify
  Installed aws-amplify (v3) to Universal (Codex, Devin, Gemini CLI, OpenCode, Windsurf) — ~/.agents/skills.
  Installed aws-amplify (v3) to Claude Code — ~/.claude/skills.
  Installed aws-amplify (v3) to Cline — ~/.cline/skills.
  Installed aws-amplify (v3) to Cursor — ~/.cursor/skills.
  Installed aws-amplify (v3) to Kiro — ~/.kiro/skills.
  Installed aws-amplify (v3) to OpenClaw — ~/.openclaw/skills.
  Installed aws-amplify (v3) to Pi — ~/.pi/agent/skills.
```

The skill is installed locally at `~/.agents/skills/aws-amplify` (Universal/OpenCode) and was loaded into the working agent session in this task, so the restart instruction was satisfied without losing context. Its references (getting-started, core-app, deployment-deploy, integration-*, backend-*) are the operating guide for create/deploy/backend/integration commands in later tasks.

## How the skill is used in this build (planned + actual log)

- T03: `aws amplifygen3 create --name as-told` + first preview `deploy` (skill: getting-started.md, deployment-deploy.md). Local `npm run build` run before deploy.
- T04/T05: local backend + migrations (`local backend add`/`local init --type fullstack`, `local migration create/apply`, `local gen-types`) per skill backend references.
- T06: environment role swap + `full` permission mode, S3/Bedrock integrations and env vars per skill integration references. Note recorded 2026-12-16: per skill security guidance, `full` mode and any production deploy require the user's go-ahead — the Gate 2 build approval covers this task list; production deploys are still confirmed with the founder at T20/T27.
- T07: deployed spike proves service_role backend access, S3, Bedrock, Transcribe through the environment role.
- T20/T27: production deploys only after founder confirmation (skill Critical Rule 3).
- T26: this file is updated with the dated command log from the completed build.

## Credentials check (no secrets recorded)

```text
$ aws sts get-caller-identity --output json
{ "UserId": "381492277789", "Account": "381492277789", "Arn": "arn:aws:iam::381492277789:root" }
```

Region: `us-east-1` (from `~/.aws/config`). The deployed app never uses these root credentials; it runs under its Amplify environment IAM role (T06).

## Build command log (actual use during BUILD MODE)

Fact. Commands run from the app folder (`/home/kiter/aws-amplify`) with AWS CLI 2.44.1; the Amplify skill's references were followed for each step (getting-started, deployment-deploy, backend-add/migrations, integration-overview/aws, backend-auth-*).

| Date (UTC) | Command(s) | Outcome |
|---|---|---|
| 2026-12-16 | `aws amplifygen3 app list` | credentials verified, empty account |
| 2026-12-16 | `aws amplifygen3 create --name as-told` | app + preview/production envs created; `amplify.jsonc` written |
| 2026-12-16 | `aws amplifygen3 deploy` (preview, repeated through build) | first deploy 200; later deploys created backend `source-upload`, applied 2 migrations, Backend READY |
| 2026-12-16 | `aws amplifygen3 local backend add`, `local migration create/apply`, `local db query`, `local gen-types`, `local run`/`local stop` | local stack verified; schema + RPC functions applied locally, then cloud via deploy |
| 2026-12-16 | `aws amplifygen3 integration connect s3/bedrock ...`, `integration get`, `var set` (plain + `--secret` via stdin), `var download .env.local`, `env edit --role-arn ... --role-permissions-mode full` | preview integrations/vars/role configured (Bedrock integrations later disconnected/deleted Dec 18 per D27; S3 integration kept) |
| 2026-12-16 | `aws amplifygen3 backend user create` (preview test users) | sign-in flows verified in browser |
| 2026-12-18 | `aws amplifygen3 integration connect --name as-told-audio -e production`, production `var set` incl. Nebius secrets, `env edit --env production --role-arn ... --full` | production configured |
| 2026-12-18 | `aws amplifygen3 deploy --env production` | production live at https://as-told.amplify.app (deployment q1dph8gurs), Backend READY on branch `production`, 2 migrations applied |
| 2026-12-18/19 | `aws amplifygen3 db query --env preview/production` | demo flagging, eval/RLS verification queries, counts |
| 2026-12-19 | `aws amplifygen3 backend user create --env preview` (RLS second user), `backend user create --env production` (owner) | isolation + seeding support |

Production deploys were made only as part of the founder-approved Gate 2 task list (T20/T27), consistent with the skill's confirmation rule.
