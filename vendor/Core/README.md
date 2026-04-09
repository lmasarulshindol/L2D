# Cubism Core for Web（手動配置）

GitHub 上の Cubism Web Samples には **ライセンス上の理由** で `live2dcubismcore.js` などのバイナリが含まれません。

## 配置手順

1. [Cubism SDK for Web のダウンロード](https://www.live2d.com/download/cubism-sdk/download-web/) から公式パッケージを取得し、ライセンスに同意する。
2. 次の **どちらか** で構いません。
   - **A（推奨・簡単）**: SDK の zip を **`vendor/Core/` 以下にそのまま展開**する（例: `vendor/Core/CubismSdkForWeb-5-r.5/...` のように二重フォルダになっていても可）。`copy_resources.js` が `live2dcubismcore.js` を探索し、内側の **`Core`** フォルダだけを `public/Core` にコピーします。
   - **B**: 展開済みパッケージ内の **`Core`** ディレクトリの内容（少なくとも `live2dcubismcore.js`、推奨: `live2dcubismcore.min.js`、`live2dcubismcore.d.ts`）を **`vendor/Core/` 直下にコピー**する。
3. リポジトリルート（`L2D/`）で `npm run copy_resources` を実行し、`public/Core` に反映する。

再配布可能なファイル一覧は `RedistributableFiles.txt`（SDK 同梱）を参照してください。
