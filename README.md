# trend-shelf-app

毎朝の Frontend AI Trend Digest を貯めて、日付ごとに読み返すための個人用アプリのコードです。

- Void（VoidZero の Vite プラグイン）＋ React Router で作っています
- Cloudflare Workers にデプロイし、Cloudflare Access で本人だけが見られるようにしています
- 記事（ダイジェスト本文）はこのリポジトリには置かず、非公開リポジトリに置いています。デプロイも非公開リポジトリの GitHub Actions から行います

## 記事の差し込み方

アプリはビルド時に `content/digests/*.md` を読み込みます（`import.meta.glob`）。

- このリポジトリの `content/digests/` は空（`.gitkeep` だけ）です。`*.md` は `.gitignore` で除外していて、CI の `no article files` ジョブも記事ファイルが入っていないことを確かめます
- 非公開リポジトリのワークフローが、このリポジトリを `actions/checkout`（`repository:` 指定）で取ってきて、記事を `content/digests/` にコピーしてからビルド・デプロイします

記事ファイルの形式:

- ファイル名: `YYYY-MM-DD.md`（1 日 1 ファイル）
- 中身: ダイジェストの Markdown（`# 概要` から始まる）

## 開発

Node.js 24 以上と `pnpm`（`packageManager` で `pnpm@12.18.0` を指定）を使用します。

```sh
pnpm install
pnpm dev
```

記事が無いと一覧は空になります。手元で表示を試すときは、`content/digests/2026-01-01.md` のように記事を置いてください（コミットはされません）。

### コマンド一覧

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | 開発サーバーを起動（`react-router dev`） |
| `pnpm run lint` | oxlint による静的解析 |
| `pnpm run typecheck` | React Router 型生成と TypeScript 型チェック |
| `pnpm run test` | Vitest による単体・結合テスト |
| `pnpm run build` | 本番向けビルド（`react-router build`） |
| `pnpm storybook` | Storybook を起動（http://localhost:6006） |
| `pnpm run build-storybook` | Storybook を静的ビルド（`storybook-static/` に出力、コミットはされません） |

### Storybook

コンポーネントとページの見た目を、記事なしで確かめるためのものです。

- ストーリーの文言・データはすべてテスト用のダミーです（「テスト見出し1」「これはStorybook用のテスト本文です。実在の記事ではありません。」など）。実在の記事・サービス名・他者の文章や画像は使いません。リンクは例示用の予約ドメイン `example.com` にしています
- テストデータは `app/stories/fixtures.ts` にまとめています。部品のストーリーは各コンポーネントの横（`app/components/*.stories.tsx`）、記事本文とページのストーリーは `app/stories/` にあります
- アプリ本体の `vite.config.ts`（Void・React Router のプラグイン入り）は Storybook では使えないため、Storybook は専用の `.storybook/vite.config.ts`（Tailwind CSS だけ）で動かします
- ページのストーリーは `createRoutesStub` で loader の代わりにテストデータを渡しています
- 目次は画面幅で出し分けているので、モバイル用はモバイル幅、デスクトップ用はデスクトップ幅で表示します
- main にマージすると `Deploy Storybook to GitHub Pages` ワークフローが Storybook を GitHub Pages（https://tminasen.github.io/trend-shelf-app/ 、誰でも見られる）に公開します。リポジトリの Settings → Pages で、Source を「GitHub Actions」にしておく必要があります

## ディレクトリ構成

```text
.storybook/         # Storybook の設定（専用の Vite 設定を含む）
app/
  assets/icons/     # SVG アイコンアセット
  components/       # ヘッダー・フッター・バッジ・カード・目次・ページャー（と各ストーリー）
  lib/digest/       # 日付解析・メタ抽出・Markdown 変換・リポジトリ
  lib/pwa/          # Service Worker の登録
  lib/read-status/  # 既読の記録（localStorage）
  routes/           # ルート定義（一覧 `/`, 記事 `/digests/:date`）
  stories/          # Storybook のテストデータ、記事本文・ページのストーリー
  app.css           # Tailwind CSS v4 テーマ定義・記事本文スタイル
  entry.server.tsx  # Cloudflare Workers 向け SSR エントリー
  root.tsx          # ルートレイアウト・Web フォント・エラーバウンダリ
  routes.ts         # ルーティング設定
public/
  manifest.webmanifest  # PWA のマニフェスト
  sw.js             # Service Worker（ページは network-first）
  icons/            # PWA・ホーム画面用アイコン
content/
  digests/          # ビルド時に記事が差し込まれる場所（このリポジトリでは空）
void.config.ts      # Worker 名と workers.dev の公開設定
```

## 既読

記事ページを開くと、その日付を既読として記録し、一覧のカードに「既読」バッジを出します。記事ページのボタンで未読に戻せます。

- 既読はブラウザの localStorage（キー `trend-shelf:read-digests`、値は日付の JSON 配列）にだけ保存します。サーバーには何も送りません
- 端末やブラウザをまたいでは共有されません（PWA と PC のブラウザは別々）。ブラウザのデータを消すと既読も消えます
- サーバー描画では localStorage が読めないので、いったん未読として描き、ブラウザで読み込んだあとに既読を反映します（`useSyncExternalStore` のサーバー用スナップショット）
- 単位は日付ごとです。項目ごとの既読はありません

## CI（`.github/workflows/ci.yml`）

PR と main への push で動きます。

| ジョブ | 内容 |
| --- | --- |
| `lint / typecheck / test / build` | 各スクリプトを実行（ビルドは記事 0 件の状態で行う） |
| `secret scan (gitleaks)` | シークレットの混入を検査 |
| `no article files` | `content/digests/*.md` がコミットされていないことを確認 |

Storybook の公開は別のワークフロー（`.github/workflows/storybook-pages.yml`）で、main への push と手動実行で動きます。

依存の更新は Dependabot（`.github/dependabot.yml`）が毎週 PR を作ります。

## デプロイ

このリポジトリにはデプロイのワークフローも Cloudflare のシークレットもありません。非公開リポジトリの `Deploy to Cloudflare` ワークフローが、次のときにこのリポジトリの main を取ってきてデプロイします。

- 記事が追加されたとき（毎朝）
- 非公開リポジトリで手動実行したとき

このリポジトリのコードを変えただけではデプロイは走らないので、main にマージしたら非公開リポジトリ側で手動実行します。

## PWA

ブラウザのメニューから「アプリをインストール」（iOS は共有メニューの「ホーム画面に追加」）でインストールできます。

- Service Worker（`public/sw.js`）は、ページと React Router のデータを **network-first** で取ります。毎朝の記事をデプロイしたら、次に開いたときに最新が出ます。キャッシュを使うのはオフラインのときだけです
- Cloudflare Access の裏でもマニフェストが読めるよう、`<link rel="manifest">` に `crossorigin="use-credentials"` を付けています
- Access のログイン画面へのリダイレクトやエラー応答はキャッシュしません。`/cdn-cgi/` とほかのオリジンには触れません
- Service Worker を変えて古いキャッシュを捨てたいときは、`sw.js` の `VERSION` を上げます
- Service Worker は本番ビルドでだけ登録します（`pnpm dev` では登録しない）
