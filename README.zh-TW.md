# GitHub Profile

GitHub Profile Card：統計與貢獻連續天數合併為單一 SVG。

英文說明：[README.md](README.md)

## 預覽

```md
![Profile Card](https://raw.githubusercontent.com/ConnectionOuOb/GithubProfile/gh-pages/card.svg)
```

`main` 上的 `profile/card.svg` 不進版控。`main` 建置成功後，Actions 才會把卡片發布到 `gh-pages`。未啟用 GitHub Pages，嵌入仍使用既有 raw URL。

## 授權

本儲存庫沒有 `LICENSE` 檔。未授予任何開源授權。

## 分支

- `main`：型別檢查、測試、產生、發布。
- `dev`：只做型別檢查與測試。

## 設定

本機：

```bash
cp .env.example .env   # 填入 GITHUB_TOKEN，勿提交
npm ci
npm test
npm run generate
npm run preview
```

Actions secret：`PROFILE_PAT`。

建議使用唯讀 fine-grained PAT。Classic PAT 使用 `read:user`；只有需要計入私有貢獻時才加 `repo`。不要授予寫入權限。

## 選項

| 變數 | 預設 | 說明 |
|----------|---------|-------------|
| `GITHUB_TOKEN` | — | PAT。也可使用 `PROFILE_PAT` 或 `GITHUB_PAT` |
| `GITHUB_USERNAME` | 自動 | 只有要查其他使用者時才填 |
| `OUTPUT_PATH` | `profile/card.svg` | 輸出路徑 |
| `SHOW_REVIEWS` | `false` | 顯示 PR review 數 |
| `LANGS_COUNT` | `20` | 顯示語言數量（1–20） |
| `HIDE_LANGUAGES` | `JavaScript` | 額外隱藏的語言 |
| `EXCLUDE_REPOS` | — | 不計入語言統計的 repo 名稱 |
