# GitHub Profile

Unified GitHub profile card: stats and contribution streak in one SVG.

GitHub Profile Card：統計與貢獻連續天數合併為單一 SVG。

## Preview / 預覽

```md
![Profile Card](https://raw.githubusercontent.com/ConnectionOuOb/GithubProfile/gh-pages/card.svg)
```

`profile/card.svg` is gitignored on `main`. After a successful `main` build, Actions publishes the card to `gh-pages`. GitHub Pages is not enabled, so the existing raw URL stays the embed source.

`main` 上的 `profile/card.svg` 不進版控。`main` 建置成功後，Actions 才會把卡片發布到 `gh-pages`。未啟用 GitHub Pages，嵌入仍使用既有 raw URL。

## License / 授權

This repository has no `LICENSE` file. No open-source license is granted.

本儲存庫沒有 `LICENSE` 檔。未授予任何開源授權。

## Branches / 分支

- `main`: typecheck, test, generate, publish.
- `dev`: typecheck and test only.

- `main`：型別檢查、測試、產生、發布。
- `dev`：只做型別檢查與測試。

## Setup / 設定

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

建議使用唯讀 fine-grained PAT。Classic PAT 使用 `read:user`；只有需要計入私有貢獻時才加 `repo`。不要授予寫入權限。

## Options

| Variable | Default | Description |
|----------|---------|-------------|
| `GITHUB_TOKEN` | — | PAT |
| `GITHUB_USERNAME` | auto | Set only to query another user |
| `OUTPUT_PATH` | `profile/card.svg` | Output path |
| `SHOW_REVIEWS` | `false` | Show PR review count |
| `LANGS_COUNT` | `20` | Top languages (1–20) |
| `HIDE_LANGUAGES` | `JavaScript` | Extra hidden languages |
| `EXCLUDE_REPOS` | — | Repo names omitted from language stats |
