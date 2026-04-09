藤優真（Yuma）— Live2D 用リソース置き場
========================================

■ この PSD について（藤優真.psd）
  - 解像度: 1138 x 3522 px（レイヤー一覧は psd_layers.txt）
  - 現在の構造は「表情差分が Smart Object」です。
    Live2D Cubism Editor は通常、ラスターのレイヤー分割を前提にします。
    インポート前に Photoshop 等で各 Smart Object を開き、
    「ラスタライズ」または中身をレイヤーとして書き出す必要があります。

■ Cubism Editor での作業（概要）
  1. ラスタ化した PSD を読み込む
  2. パーツ分け・メッシュ・パラメータ設定
  3. ランタイム用に書き出し（フォルダ名と model3.json のファイル名を同じにする）
     例: Yuma.model3.json をこのフォルダ直下に置く

■ このフォルダに置くファイル（書き出し後）
  - Yuma.model3.json
  - Yuma.moc3 / テクスチャ / motions / expressions など（Editor が出力した一式）

■ Web アプリに載せる手順
  1. npm run copy_resources（custom/Resources/Yuma が public/Resources/Yuma にマージされる）
  2. src/lappdefine.ts の ModelDir に 'Yuma' を追加（まだ無い場合）
  3. src/actionBindings.ts の Expression 候補を、model3.json の Expression 名に合わせる

■ 表情名の対応ヒント（PSD レイヤー名 → Editor で付ける名前の例）
  - 通常 → Neutral または clearExpression
  - 笑顔 → Smile
  - 怒り → Angry
  - 照れ → Embarrassed または Blush
  - 悲哀 → Sad
  （「驚き」は PSD に無いので、必要なら差分を追加）

■ レイヤー一覧の再生成
  プロジェクトルートで:
    py -3 scripts/extract_psd_layers.py 藤優真.psd -o custom/Resources/Yuma/psd_layers.txt
