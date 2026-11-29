# RepoPulse development gates

Run npm ci and npm run preflight with the pinned Node and npm versions before pushing. UI changes and their regression tests must be in the same commit. Use src/design-tokens.json for reference geometry. Never skip or weaken accessibility or functional tests to pass CI. Do not merge main without owner approval. Enable hooks with git config core.hooksPath .githooks. Release only after all required jobs pass.
