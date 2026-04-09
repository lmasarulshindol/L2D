# L2D — Live2D Cubism Web ビューア

[Cubism SDK for Web](https://www.live2d.com/cubism-sdk-manual/cubism-sdk-for-web/) の **TypeScript 公式サンプル（Demo）** をベースに、Vite でビルドできる構成にまとめたものです。マウス／タッチでモデルを操作する公式デモの挙動に加え、**Web カメラ + MediaPipe** による顔追従（視線・口・まばたき）と、**OBS 向けクロマキー背景**オプションを組み込んであります。

## 必要な環境

- **Node.js**（LTS 推奨）
- **Git**（`postinstall` でベンダーを取得するため）
- **Live2D Cubism Core for Web**（`live2dcubismcore.js`）— ライセンス同意のうえ、[Cubism SDK for Web](https://www.live2d.com/download/cubism-sdk/download-web/) から入手し、下記のとおり配置してください。

## セットアップ

```bash
cd L2D
npm install
```

`npm install` 完了時に `postinstall` が実行され、次が **自動で** `vendor/` にクローンされます（未配置の場合のみ）。

- [CubismWebFramework](https://github.com/Live2D/CubismWebFramework)（タグ `5-r.5`）
- [CubismWebSamples](https://github.com/Live2D/CubismWebSamples)（タグ `5-r.5`、サンプルモデル・背景画像用）

手動で再取得する場合:

```bash
npm run bootstrap
```

### Cubism Core（必須・手動）

GitHub には **Core バイナリ**（`live2dcubismcore.js` 等）が含まれません。公式 SDK を **`vendor/Core/` 以下に zip 展開**するか、パッケージ内の **`Core` フォルダの中身だけ** `vendor/Core/` に置いてください（展開だけでも `copy_resources` が `live2dcubismcore.js` を見つけます）。

- `live2dcubismcore.js`（必須）
- `live2dcubismcore.min.js`（任意）
- `live2dcubismcore.d.ts`（任意・公式の型定義で開発体験が向上します。未配置時は同梱のスタブ `vendor/Core/live2dcubismcore.d.ts` で型チェックします）

詳細は [vendor/Core/README.md](vendor/Core/README.md) を参照してください。

コピー後、リソースを `public/` に反映します。

```bash
npm run copy_resources
```

### 自前モデル（藤優真 / Yuma など）

公式サンプルに加えて **自分で書き出した model3 一式**を載せる場合は、**`custom/Resources/<モデルID>/`** に置きます。`npm run copy_resources` の最後に **`public/Resources/<モデルID>/` へ上書きマージ**されます（公式の Haru 等はそのまま残ります）。

- 例: [`custom/Resources/Yuma/README.txt`](custom/Resources/Yuma/README.txt) — 藤優真用。レイヤー一覧は [`custom/Resources/Yuma/psd_layers.txt`](custom/Resources/Yuma/psd_layers.txt)（`scripts/extract_psd_layers.py` で再生成可）。
- **`src/lappdefine.ts` の `ModelDir`** にディレクトリ名（例: `'Yuma'`）を追加する。
- ディレクトリ名と **`*.model3.json` のファイル名**は一致させること（例: `Yuma/Yuma.model3.json`）。

## 開発サーバー

```bash
npm start
```

ブラウザで `http://localhost:5000` を開きます（`vite.config.mts` の `server.port`）。

ビルド時に `index.html` に関する Vite の警告（`live2dcubismcore.js` が module でない）が出ることがありますが、**意図どおり**クラシックスクリプトとして読み込んでいるため、そのままで問題ありません。

## 本番ビルド

```bash
npm run build:prod
```

成果物は `dist/` です。静的ホストに `dist/` を配置してください。

## モデルの差し替え

1. Cubism Editor から書き出したモデル一式（`.model3.json`、`.moc3`、`textures/` 等）を **`public/Resources/<モデルフォルダ名>/`** に置く（`npm run copy_resources` 実行後の `public` 以下に直接置いてもよい）。
2. [`src/lappdefine.ts`](src/lappdefine.ts) の `ModelDir` に、そのフォルダ名を追加する（既存の `Haru` / `Hiyori` などと同様）。

```ts
export const ModelDir: string[] = [
  'Hiyori',
  'MyModel',
];
```

`ModelDir` の順序が UI の切り替え順になります。

## 操作（インタラクション）

配信で「見えている枠＝そのまま OBS に映す」ことを優先し、**公式 Demo の「ドラッグ＝モデル視線」**から次のように変えています（調整は [`src/lappdefine.ts`](src/lappdefine.ts)）。

| 操作 | 内容 |
|------|------|
| **ドラッグ**（左・中・右ボタン／タッチ） | **ビューのパン**（キャラ枠の平行移動＝カメラを動かすイメージ） |
| **Alt + ドラッグ** | **モデル視線**（`setDragging`／カメラ OFF 時のみ有効。`ViewLookDragUsesAltKey` が `false` のときは従来どおりドラッグ＝視線、**Shift+ドラッグ**でパン） |
| **ホイール縦** | カーソル位置中心の **拡大・縮小**（`ViewMinScale`〜`ViewMaxScale`） |
| **ホイール横**（トラックパッドの横スワイプ等） | **左右パン** |
| **ダブルクリック**（キャンバス） | ビュー **リセット**（位置・拡大率を初期化） |
| **R** | 同上（入力欄フォーカス時は無効） |
| **+ / -**（メインキー／テンキー） | 画面中心を軸に **ズーム** |
| **タップ / クリック** | ほぼ動かずに離したときのみ **ヒット判定**（パンした直後にモーションが誤爆しないよう移動量しきい値あり） |
| **歯車** | 上記タップ条件を満たしたクリックで **モデル切替** |

右クリックのブラウザメニューはキャンバス上では出ません（パンドラッグ用）。

### 画面下のアクションボタン

画面下に **ニュートラル / 笑顔 / 驚き / 泣き顔 / 怒り** ボタンがあります（**Expression のみ**。体のモーションはタップやアイドルなど、SDK 既存の経路で再生されます）。`model3.json` の **Expressions** に登録された名前のうち、[`src/actionBindings.ts`](src/actionBindings.ts) の `candidates` と一致するものを順に適用します（公式 Haru の `F01`〜`F08` も候補に含めています）。自前モデルでは `candidates` を編集してください。該当する Expression が無いモデルではボタンは効果が無い場合があります。

#### Live2D 公式に沿ったアクション実装（調査メモ）

挙動が怪しいときは、次の**公式マニュアル**とサンプル実装の前提に立ち返ると整理しやすいです。

| 種類 | データ | 管理クラス（Web） | 用途の目安 |
|------|--------|-------------------|------------|
| **表情** | `.exp3.json`（Expression） | `CubismExpressionMotionManager`（`LAppModel` 内 `_expressionManager`） | 口・眉など**状態**の合成。加算／乗算／上書き。 |
| **モーション** | `.motion3.json`（タイムライン） | `CubismMotionManager`（`_motionManager`） | 体・顔の**時間変化**する演技。`startMotion` / `startMotionPriority` と**優先度**（Idle / Normal / Force 等）。 |

- **表情の説明**: [About Expression Motion](https://docs.live2d.com/en/cubism-sdk-manual/expression/)（Expression は通常モーションとは別マネージャ・合成方式が異なる）
- **モーションの説明**: [About Motion](https://docs.live2d.com/en/cubism-sdk-manual/motion/)（`startMotionPriority`、フェード、優先度）
- **優先度・予約**: 同じ `CubismMotionManager` 内では、優先度と `ReserveMotion` のルールで再生が制御される（公式サンプルの `PriorityIdle` / `PriorityNormal` と同じ考え方）
- **複数マネージャで部位分担**: 腕用と体用で `CubismMotionManager` を分ける例と注意（後からかかった更新がパラメータを上書きする）は [Manage Motion Differently for Each Part（チュートリアル）](https://docs.live2d.com/4.2/en/cubism-sdk-tutorials/multi-motion-management-java/) ※ Java 向けだが考え方は SDK 共通

**このプロジェクトでの注意点**

1. **アクションボタン**はすべて `setExpression` / `clearExpression`（Expression）です。モデルに無い **Name** だと何も起きないので、`model3.json` の Expressions と `actionBindings.ts` の候補を一致させること。
2. **体のモーション**（腕を振る等）は SDK に専用の「振る」API は無く、**Editor で作った `.motion3.json` を `startMotion` で再生する**のが通常です。本アプリではタップ・Idle など既存の経路で再生され、アクションバーからは触りません。
3. **カメラの MediaPipe** は `loadParameters`〜`saveParameters` の外側に近いタイミングでパラメータを上書きしており、**体モーション・表情と同じパラメータ**を触ると競合しやすい。現在は `PriorityNormal` 以上の体モーション中はカメラ上書きを止めている。

## カメラ追従（配信向け）

画面左下の **「配信・カメラ」** パネルから **カメラ開始** を押すと、ブラウザがカメラ権限を求めます。許可後、顔の向きに合わせて **視線（ドラッグ相当）** が動き、顔の変換行列から **首の傾き（`ParamAngleZ`）** を推定して載せます。ブレンドシェイプが取れるモデルでは **口・まばたき** に加え、`mouthSmileLeft`/`Right`、`browInnerUp`、`cheekSquint` などから **笑顔・眉・頬** を補助します。さらに **Hand Landmarker** で両手の手首位置を検出し、モデルに **`ParamArmLA` / `ParamArmRA`（および左右の開き `ParamArmLB` / `ParamArmRB`）** があれば腕に反映します（上半身・自宅配信向けの想定。パラメータが無いモデルでは無視されます）。

自撮りカメラで左右が逆に感じる場合は [`src/streamingConfig.ts`](src/streamingConfig.ts) の **`HAND_SWAP_ARMS_FOR_SELFIE`** を `true` に試してください。腕の振れ幅は **`HAND_ARM_VERTICAL_SCALE`** などで調整できます。

**体モーション**（`TapBody` など `PriorityNormal` 以上）再生中は、カメラからの **視線ドラッグ・首ロール・表情ブレンド・手首→腕**の上書きをすべて止め、モーションを優先します。アイドル（`PriorityIdle`）の間だけカメラが効きます。コード上は「手＝`ParamArm*` のみ」「顔＝首ロール＋口・目・眉・頬のみ」と分離しています。

カメラ ON 中は **顔が視線を担当**するため **Alt+ドラッグの視線**は使いません。通常ドラッグは **ビューパン**のままなので、OBS に映す枠をその場で合わせられます。感度は [`src/streamingConfig.ts`](src/streamingConfig.ts) の定数で調整できます。

初回は **MediaPipe** の WASM と **顔・手** の推論モデル（Google ストレージ）を取得するため、ネットワークが必要です。GPU で初期化に失敗した場合は **CPU** に自動フォールバックします。手のモデルだけ初期化に失敗した場合は **顔追従のみ**続行し、コンソールに警告を出します。

### OBS などでの取り込み

1. 本アプリを **全画面またはウィンドウ**で表示する。
2. OBS に **ウィンドウキャプチャ**または**ブラウザ**ソースで取り込む（解像度はブラウザ／`CanvasSize` に合わせる）。
3. **「クロマキー用 緑背景」** にチェックを入れると、WebGL のクリア色が緑になり、背景画像・歯車アイコンは非表示になります。OBS の **クロマキー** フィルタで緑を透過すると、キャラだけを重ねやすくなります（ライブでは照明・エッジノイズに注意）。

カメラプレビュー用の小さな動画はパネル内に表示されます。取り込み範囲から余白で切り取るか、必要ならブラウザのズームで調整してください。

## ライセンス・表示義務

- **Cubism Web Framework / Samples のソース**: Live2D Open Software License（各リポジトリの `LICENSE.md` 等を参照）。
- **Cubism Core**: Live2D Proprietary Software License（SDK 同梱の契約に従ってください）。
- **MediaPipe（`@mediapipe/tasks-vision`）**: [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0)。顔推論モデルは実行時に Google の配布元から取得されます。
- 再配布可能ファイルの一覧は SDK の `Core/RedistributableFiles.txt` を参照してください。

## トラブルシューティング

| 現象 | 対処 |
|------|------|
| 画面が真っ黒／Console に Core 関連エラー | `vendor/Core/live2dcubismcore.js` を配置し、`npm run copy_resources` を再実行。 |
| `npm install` で vendor が取れない | プロキシ・ファイアウォールを確認し、`npm run bootstrap` を手動実行。 |
| Windows で `copy_resources` が失敗する | 当プロジェクトは `fs.cpSync` の代わりに再帰コピーを使っています。最新の `copy_resources.js` を確認してください。 |

## テスト

```bash
npm test
```

TypeScript の型チェック（`tsc --noEmit`）です。
