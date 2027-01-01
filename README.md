# GitHub Profile

Unified GitHub profile card: stats and contribution streak in one SVG.

Traditional Chinese documentation: [README.zh-TW.md](README.zh-TW.md)

## Preview

```md
![Profile Card](https://raw.githubusercontent.com/ConnectionOuOb/GithubProfile/gh-pages/card.svg)
```

`profile/card.svg` is gitignored on `main`. After a successful `main` build, Actions publishes the card to `gh-pages`. GitHub Pages is not enabled, so the existing raw URL stays the embed source.

## License

This repository has no `LICENSE` file. No open-source license is granted.

## Branches

- `main`: typecheck, test, generate, publish.
- `dev`: typecheck and test only.

## Setup

Local:

```bash
cp .env.example .env   # set GITHUB_TOKEN, do not commit
npm ci
npm test
npm run generate
npm run preview
```

Actions secret: `PROFILE_PAT`.

Prefer a fine-grained PAT with read-only access to the account metadata and repositories needed for public stats. A classic PAT needs `read:user`. Add `repo` only if private contribution counts must be included. Do not grant write scopes.

## Options

| Variable | Default | Description |
|----------|---------|-------------|
| `GITHUB_TOKEN` | — | PAT. `PROFILE_PAT` and `GITHUB_PAT` are also accepted |
| `GITHUB_USERNAME` | auto | Set only to query another user |
| `OUTPUT_PATH` | `profile/card.svg` | Output path |
| `SHOW_REVIEWS` | `false` | Show PR review count |
| `LANGS_COUNT` | `20` | Top languages (1–20) |
| `HIDE_LANGUAGES` | `JavaScript` | Extra hidden languages |
| `EXCLUDE_REPOS` | — | Repo names omitted from language stats |
