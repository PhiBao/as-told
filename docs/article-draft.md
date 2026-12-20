# As Told — a recipe that answers in her own voice, and says so when she didn't

*Draft generated with the local voice-writer model (`engineer-voice`, Ollama) section by section, then assembled and fact-checked for publication. Required Builder Center sections (a)–(g) are marked in comments below only in this draft copy — remove comments before posting if desired.*

**Live app:** https://as-told.amplify.app · **Code:** https://github.com/PhiBao/as-told · **Category:** `#daily-life-enhancement`

## Why this exists

AI doesn't replace the actual experience of cooking with family. It just makes a copy. And in the process, it erases the history and memory. We don't want a world where people think they know how to make something because they followed an algorithm. We want to keep the messiness. The smell. The taste. The story behind the recipe.

Most family recipes were never written down anyway. They live in one person's hands and voice, in phrases like "a handful" and "until it smells right." When you move away, cooking that food still means calling home and hoping someone picks up. As Told exists for that phone call: record the cook telling the dish once, in her own words, and let the recipe answer for itself after that.

## What I built

As part of the AWS Amplify Your Ideas hackathon, I built an app that lets users record a family recipe once in their own voice, transcribe it with timestamps, split it into steps, and answer cooking questions by playing back their recorded clip. Questions they never answered get saved for them to answer later by voice, never invented.

Under the hood it is a Next.js app on AWS Amplify Gen 3 (Basic free tier): Postgres with pgvector stores passages and embeddings, row-level security keeps each family's recordings private, S3 holds the original audio, and Amazon Transcribe produces the word timestamps that let every quote cite the exact moment it was spoken. The answerability gate is deliberately boring: a model may only pick which recorded passage (if any) answers the question, or return "none."

## The moment it clicked

I asked the demo a question the cook never covered, whether honey can replace sugar. The app refused to guess, said she never said that, and saved the question for her.

Minutes later her recorded answer played for the same question. The insight: refusing to answer is a feature when the source is a real person's voice and memory.

That refusal is the product. A recipe helper that invents quantities sounds helpful right up until dinner is wrong and nobody can tell you why. As Told would rather say "she never said" and put the question in front of the one person who can answer it — in her own voice, recorded on her phone through a private kitchen link, no account needed.

## A tip that saved the build

Split transcripts deterministically with word timestamps and pauses. Don't ask a model to invent steps or tidy quotes: every displayed word should trace back to an audio moment a judge can replay. Ground retrieval in Postgres (pgvector HNSW worked well), and constrain the gate model to returning only a candidate index or "none." If anything outside that enum comes back, treat it as a service error to retry, never as an answer.

## What I learned

Learn how to use the Bedrock API: the Bedrock model is trained on AWS and requires special access to use it. The best way to get started is through the AWS website.

Use bounded retries for cold starts: a cold start is when you call an endpoint for the first time in a given hour and receive a 502. This is because the server needs to warm up, which takes a few seconds. We used bounded retries to ensure we didn't get stuck in a 502 loop.

Use real recordings for evaluations: a model is evaluated on how well it can answer questions based on the context provided. However, synthetic voice samples are not as effective as real ones. Therefore, it's recommended to use real recordings for evaluation.

That last lesson is personal. Bedrock model access was blocked on my AWS account during the hackathon (account verification), so embeddings and the gate moved to Nebius TokenFactory with a single environment-variable swap. The hackathon Terms require the AWS Agent Toolkit with the Amplify skill and a live app on the Amplify free tier — both used throughout (install logs and deploy history are in `docs/agent-toolkit.md` in the repo). And the current demo voice is a disclosed synthetic test fixture: it proves the pipeline honestly, but clean generated speech makes eval numbers an upper bound. A real kitchen recording will be harder, and the eval script in the repo is ready for it.

## Cost to run

Amplify Gen 3 Basic is $0/month (hosting, Postgres, and auth included; resources pause at free allowances instead of billing overage). S3 storage and Transcribe minutes for hackathon-scale use were covered by free allowances and credits — measured AWS spend during the build was effectively $0.00 against a $10/month budget alarm. Embeddings and gate calls run on Nebius TokenFactory at per-token pricing; total hackathon volume (dozens of asks and passage embeddings, with an 8-token cap on gate replies) rounds to cents. Full evidence: `docs/cost.md` in the repo.

## Try it

Ask the live demo how much butter goes in at the end, then ask whether to add red wine. One answer plays a clip. The other says she never said — and that's the whole point.

- Live app: https://as-told.amplify.app
- Code: https://github.com/PhiBao/as-told
- Category: `#daily-life-enhancement`
