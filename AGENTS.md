# AGENTS.md

くじびき市民会議をつくろう：手を挙げた人の「池」から、わく（グループごとの人数）を守って会議の人をくじで選ぶと、グループによって選ばれやすさに差が出ることを確かめる学習ゲーム（デジタル民主主義の関連作。みんなの意見マップ iken-map と紹介し合う）。1日5問（どっちが選ばれやすい？・何％？・何倍？・そろうわくは？ など）と、人数とわくを動かしてくじを1回・1000回引く「くじの実験室」。`index.html` と `data.js`（問題の種類と計算・くじ）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 確率の検算（別に書いた計算・1万回のくじと理論値）・問題（20種類×3000問）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・2段目・くじの実験室・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- しくみの説明は Flanigan, Gölz, Gupta, Hennig, Procaccia (2021) "Fair algorithms for selecting citizens' assemblies"（Nature 596, 548–552。本文は PubMed Central PMC8387237）に書いてあることだけ（2026-11-30 に読んだ。引用は共有フォルダ `games/kuji-kaigi-research.md`）。決まりの問題を足すときは論文を読み直し、`qa/run.mjs` の表 `FACT` にも足す。
- 確率の数は決め打ちしない。`data.js` が池の人数とわくから計算し（わくあり：わく÷そのグループの人数、わくなし：会議の人数÷池の人数）、実験室の棒はその場で引いたくじ（`G.draw`・`G.simulate`）。QA は別に書いた計算と、1万回のくじが理論値に近いかを見る。
- 池の人数・グループは作り話。政党・政治家・国の名前を出さない（QA が見る）。グループは「大学を出た人／出ていない人」「若い人／年配の人」「町の中心に住む人／はずれに住む人」。性別のグループは使わない（だれでも遊べるように。game-dev.md A の決まり）。
- 問題は2つの形。計算の問題（`K`）は正解したら2段目「答えを出すのに使った計算は？」（わく÷グループ・会議÷池・わく÷会議・グループ÷池）。決まりの問題（`F`）に2段目は無い。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ（実験室のくじは `G.rng` を時刻の種で使う）。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目・復習（1→3→7日後）。記録 `kjk-v1`・文字 `kjk-fs`・復習 `kjk-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）・引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）・game-core・kiroku・GameStore は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は 活火山の物差し（kakazan-monosashi）から写した。写し元の言葉が残っていないかを QA が見る。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
