/**
 * 配信・カメラトラッキング用の調整定数（モデルや好みに合わせて変更可）
 */

/** 顔のヨー（左右）→ Live2D 視線ドラッグ X への感度 */
export const FACE_DRAG_SCALE_X = 0.035;

/** 顔のピッチ（上下）→ ドラッグ Y への感度（上下が逆なら FACE_DRAG_INVERT_Y を true に） */
export const FACE_DRAG_SCALE_Y = 0.045;

/** true のときドラッグ Y の符号を反転（環境によって前後が逆の場合） */
export const FACE_DRAG_INVERT_Y = false;

/** ドラッグ値のクランプ（論理座標系・目安） */
export const FACE_DRAG_CLAMP = 2.5;

/** 頭部入力の平滑化（0〜1、大きいほど素早く追従） */
export const FACE_SMOOTHING = 0.35;

/** 顔行列から得たロール（首の傾き）を ParamAngleZ に載せる（モデルに ParamAngleZ がある場合） */
export const FACE_ROLL_ENABLED = true;

/** ロール角の感度（ラジアン→度のあとに掛ける） */
export const FACE_ROLL_SCALE = 1.0;

/** ParamAngleZ へのクランプ（度・目安） */
export const FACE_ROLL_CLAMP = 30;

/** ロールの符号が逆なら true */
export const FACE_ROLL_INVERT = false;

/** ロール用の平滑化（小さいほどなめらか） */
export const FACE_ROLL_SMOOTHING = 0.3;

/** MediaPipe Hand Landmarker を使う（手首から腕パラメータへ） */
export const HAND_TRACKING_ENABLED = true;

/** 自撮り映像では左右が入れ替わりやすい。true で Left/Right の腕割り当てを入れ替える */
export const HAND_SWAP_ARMS_FOR_SELFIE = false;

/** 手首の高さ（画面上）→ ParamArmLA / ParamArmRA の大きさ（度・目安） */
export const HAND_ARM_VERTICAL_SCALE = 28;

/** 手首の左右オフセット → ParamArmLB / ParamArmRB（度・目安） */
export const HAND_ARM_SPREAD_SCALE = 12;

/** 腕パラメータのクランプ（絶対値） */
export const HAND_ARM_CLAMP = 35;

/** 腕の平滑化 */
export const HAND_SMOOTHING = 0.28;

/** mouthSmileLeft/Right の平均 → ParamMouthForm */
export const SMILE_TO_MOUTH_FORM = 0.85;

/** browInnerUp → 眉 Y（左右同じ値） */
export const BROW_INNER_TO_BROW_Y = 0.35;

/** cheekSquint の平均 → ParamCheek */
export const CHEEK_SQUINT_TO_CHEEK = 0.65;

/** jawOpen ブレンドシェイプ → ParamMouthOpenY の倍率 */
export const MOUTH_OPEN_SCALE = 1.15;

/** 口のブレンドスコアに掛ける係数（ノイズ抑制） */
export const MOUTH_OPEN_GATE = 1.0;

/** まばたきブレンドシェイプ → 目開きパラメータへの影響（0〜1） */
export const EYE_BLINK_WEIGHT = 0.85;
