/**
 * MediaPipe Face / Hand Landmarker + Web カメラで追従し、Live2D に反映する。
 *
 * 責務の分離:
 * - 視線（ドラッグ相当）… tick 内で onDrag のみ。体モーション優先時は送らない。
 * - 手… ParamArm* のみ（手首トラッキング）。顔・口とは独立。
 * - 顔… ParamAngleZ（首ロール）とブレンド由来の口・目・眉・頬のみ。腕パラメータは触らない。
 * いずれも shouldSuppressCameraMotionOverlay（TapBody 等）の間はモデルに書き込まない。
 */

import { FaceLandmarker, FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { CubismFramework } from '@framework/live2dcubismframework';
import { CubismDefaultParameterId } from '@framework/cubismdefaultparameterid';
import { CubismModel } from '@framework/model/cubismmodel';

import { LAppDelegate } from './lappdelegate';
import { LAppLive2DManager } from './lapplive2dmanager';
import { LAppModel } from './lappmodel';
import * as StreamingConfig from './streamingConfig';

const MP_VERSION = '0.10.34';
const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** row-major 4x4 の回転部分から Tait-Bryan 角（ラジアン、XYZ）を近似 */
function eulerFromRowMajor4x4(m: Float32Array | number[]): { x: number; y: number; z: number } {
  const m11 = m[0];
  const m12 = m[1];
  const m13 = m[2];
  const m21 = m[4];
  const m22 = m[5];
  const m23 = m[6];
  const m31 = m[8];
  const m32 = m[9];
  const m33 = m[10];

  let x: number;
  let y: number;
  let z: number;

  y = Math.asin(clamp(-m31, -1, 1));
  const c = Math.cos(y);
  if (Math.abs(c) > 0.001) {
    x = Math.atan2(m32, m33);
    z = Math.atan2(m21, m11);
  } else {
    x = Math.atan2(-m23, m22);
    z = 0;
  }
  return { x, y, z };
}

export class FaceTrackingService {
  private static _instance: FaceTrackingService | null = null;

  static get instance(): FaceTrackingService {
    if (!FaceTrackingService._instance) {
      FaceTrackingService._instance = new FaceTrackingService();
    }
    return FaceTrackingService._instance;
  }

  private _landmarker: FaceLandmarker | null = null;
  private _handLandmarker: HandLandmarker | null = null;
  /** 手の初期化を試みたか（失敗後は null のまま） */
  private _handInitAttempted = false;
  private _video: HTMLVideoElement | null = null;
  private _stream: MediaStream | null = null;
  private _cameraOn = false;
  private _initPromise: Promise<void> | null = null;
  private _lastVideoTime = -1;
  private _smoothX = 0;
  private _smoothY = 0;
  private _smoothRollZ = 0;
  private _smoothArmL = 0;
  private _smoothArmR = 0;
  private _smoothArmLB = 0;
  private _smoothArmRB = 0;
  private _statusText = '';
  /** 直近フレームの表情ブレンド（口・目）。model.update 内の onLateUpdate の後で適用する */
  private _lastBlendCategories: { categoryName: string; score: number }[] | null =
    null;

  /** ポインタドラッグと競合させない（カメラが視線を支配） */
  get cameraControlsLook(): boolean {
    return this._cameraOn;
  }

  get statusMessage(): string {
    return this._statusText;
  }

  /** WASM + モデル読み込み（初回カメラ開始時に呼ばれる） */
  async ensureInitialized(): Promise<void> {
    if (this._landmarker && this._handInitAttempted) {
      return;
    }
    if (this._initPromise) {
      return this._initPromise;
    }
    this._statusText = 'MediaPipe を読み込み中…';
    this._initPromise = (async () => {
      const wasmPath = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
      const fileset = await FilesetResolver.forVisionTasks(wasmPath);
      if (!this._landmarker) {
        const common = {
          runningMode: 'VIDEO' as const,
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5
        };
        try {
          this._landmarker = await FaceLandmarker.createFromOptions(fileset, {
            ...common,
            baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'GPU' }
          });
        } catch {
          this._landmarker = await FaceLandmarker.createFromOptions(fileset, {
            ...common,
            baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'CPU' }
          });
        }
      }

      if (!this._handInitAttempted && StreamingConfig.HAND_TRACKING_ENABLED) {
        this._handInitAttempted = true;
        const handCommon = {
          runningMode: 'VIDEO' as const,
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        };
        try {
          try {
            this._handLandmarker = await HandLandmarker.createFromOptions(fileset, {
              ...handCommon,
              baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' }
            });
          } catch {
            this._handLandmarker = await HandLandmarker.createFromOptions(fileset, {
              ...handCommon,
              baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' }
            });
          }
        } catch (e) {
          console.warn('[FaceTrackingService] HandLandmarker の初期化に失敗しました（腕追従は無効）', e);
          this._handLandmarker = null;
        }
      } else if (!this._handInitAttempted) {
        this._handInitAttempted = true;
      }

      this._statusText = 'MediaPipe 準備完了';
    })().catch((e: unknown) => {
      this._statusText = `初期化失敗: ${e}`;
      this._initPromise = null;
      throw e;
    });
    return this._initPromise;
  }

  async startCamera(previewVideo?: HTMLVideoElement | null): Promise<void> {
    await this.ensureInitialized();
    if (this._cameraOn) {
      return;
    }
    this._video = previewVideo ?? document.createElement('video');
    this._video.playsInline = true;
    this._video.muted = true;
    this._stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    this._video.srcObject = this._stream;
    await this._video.play();
    this._cameraOn = true;
    this._lastVideoTime = -1;
    this._statusText = 'カメラ追従 ON';
  }

  stopCamera(): void {
    if (this._stream) {
      for (const t of this._stream.getTracks()) {
        t.stop();
      }
      this._stream = null;
    }
    if (this._video) {
      this._video.srcObject = null;
    }
    this._cameraOn = false;
    this._lastVideoTime = -1;
    this._smoothX = 0;
    this._smoothY = 0;
    this._smoothRollZ = 0;
    this._smoothArmL = 0;
    this._smoothArmR = 0;
    this._smoothArmLB = 0;
    this._smoothArmRB = 0;
    this._lastBlendCategories = null;
    const mgr = this.getManager();
    if (mgr) {
      mgr.onDrag(0, 0);
    }
    this._statusText = 'カメラ停止';
  }

  private getManager(): LAppLive2DManager | null {
    return LAppDelegate.getInstance().getLive2DManager();
  }

  /**
   * 毎フレーム、描画前に呼ぶ。検出値の更新と、体モーションと競合しないときだけ視線 onDrag。
   */
  tickBeforeRender(): void {
    if (!this._cameraOn || !this._landmarker || !this._video) {
      return;
    }
    if (this._video.readyState < 2) {
      return;
    }
    const t = this._video.currentTime;
    if (t === this._lastVideoTime) {
      return;
    }
    this._lastVideoTime = t;

    const now = performance.now();
    const result = this._landmarker.detectForVideo(this._video, now);
    const mgr = this.getManager();
    if (!mgr) {
      return;
    }

    const model = mgr.getCurrentModel();
    const motionBlocks = model?.shouldSuppressCameraMotionOverlay() ?? false;

    let targetRoll = 0;
    const matrix = result.facialTransformationMatrixes?.[0]?.data;
    if (matrix && matrix.length >= 16) {
      const { x, y, z } = eulerFromRowMajor4x4(
        matrix instanceof Float32Array ? matrix : Array.from(matrix)
      );
      const degX = (x * 180) / Math.PI;
      const degY = (y * 180) / Math.PI;
      const tx = clamp(degY * StreamingConfig.FACE_DRAG_SCALE_X, -StreamingConfig.FACE_DRAG_CLAMP, StreamingConfig.FACE_DRAG_CLAMP);
      const ySign = StreamingConfig.FACE_DRAG_INVERT_Y ? -1 : 1;
      const ty = clamp(
        degX * StreamingConfig.FACE_DRAG_SCALE_Y * ySign,
        -StreamingConfig.FACE_DRAG_CLAMP,
        StreamingConfig.FACE_DRAG_CLAMP
      );
      const s = StreamingConfig.FACE_SMOOTHING;
      this._smoothX += (tx - this._smoothX) * s;
      this._smoothY += (ty - this._smoothY) * s;

      // 視線は Live2D のドラッグ系のみ。体モーション（TapBody 等）中は送らない
      if (!motionBlocks) {
        mgr.onDrag(this._smoothX, this._smoothY);
      }

      if (StreamingConfig.FACE_ROLL_ENABLED) {
        const degZ = ((z * 180) / Math.PI) * StreamingConfig.FACE_ROLL_SCALE;
        const zSign = StreamingConfig.FACE_ROLL_INVERT ? -1 : 1;
        targetRoll = clamp(degZ * zSign, -StreamingConfig.FACE_ROLL_CLAMP, StreamingConfig.FACE_ROLL_CLAMP);
      }
    }

    const rs = StreamingConfig.FACE_ROLL_SMOOTHING;
    this._smoothRollZ += (targetRoll - this._smoothRollZ) * rs;

    let targetArmL = 0;
    let targetArmR = 0;
    let targetArmLB = 0;
    let targetArmRB = 0;

    if (StreamingConfig.HAND_TRACKING_ENABLED && this._handLandmarker) {
      const handResult = this._handLandmarker.detectForVideo(this._video, now);
      const landmarks = handResult.landmarks;
      const handedness = handResult.handedness?.length ? handResult.handedness : handResult.handednesses;
      const scaleV = StreamingConfig.HAND_ARM_VERTICAL_SCALE;
      const scaleH = StreamingConfig.HAND_ARM_SPREAD_SCALE;
      const hc = StreamingConfig.HAND_ARM_CLAMP;

      for (let i = 0; i < landmarks.length; i++) {
        const wrist = landmarks[i][0];
        if (!wrist) {
          continue;
        }
        const label = handedness[i]?.[0]?.categoryName ?? '';
        const vertical = clamp((0.5 - wrist.y) * 2, -1, 1) * scaleV;
        const spread = clamp((wrist.x - 0.5) * 2, -1, 1) * scaleH;
        let isLeft = label === 'Left';
        let isRight = label === 'Right';
        if (StreamingConfig.HAND_SWAP_ARMS_FOR_SELFIE) {
          const tmp = isLeft;
          isLeft = isRight;
          isRight = tmp;
        }
        if (isLeft) {
          targetArmL = clamp(vertical, -hc, hc);
          targetArmLB = clamp(spread, -hc, hc);
        } else if (isRight) {
          targetArmR = clamp(vertical, -hc, hc);
          targetArmRB = clamp(spread, -hc, hc);
        }
      }
    }

    const hs = StreamingConfig.HAND_SMOOTHING;
    this._smoothArmL += (targetArmL - this._smoothArmL) * hs;
    this._smoothArmR += (targetArmR - this._smoothArmR) * hs;
    this._smoothArmLB += (targetArmLB - this._smoothArmLB) * hs;
    this._smoothArmRB += (targetArmRB - this._smoothArmRB) * hs;

    const blend = result.faceBlendshapes?.[0];
    this._lastBlendCategories = blend?.categories ?? null;
  }

  /**
   * LAppModel.update 内、onLateUpdate の直後に呼ぶ。
   * 体モーションと競合する場合は何も書き込まない。それ以外は手用・顔用を分けて適用。
   */
  applyExpressionOverlay(model: LAppModel): void {
    if (!this._cameraOn) {
      return;
    }
    const cubism = model.getModel();
    if (!cubism) {
      return;
    }

    if (model.shouldSuppressCameraMotionOverlay()) {
      return;
    }

    this.applyCameraHandParamsOnly(cubism);
    this.applyCameraFaceParamsOnly(cubism);
  }

  /** ParamArmLA/RB/LB/RB のみ（手首トラッキング）。無効時は腕パラメータに触れない。 */
  private applyCameraHandParamsOnly(cubism: CubismModel): void {
    if (!StreamingConfig.HAND_TRACKING_ENABLED || !this._handLandmarker) {
      return;
    }
    this.setParamIfExists(cubism, CubismDefaultParameterId.ParamArmLA, this._smoothArmL);
    this.setParamIfExists(cubism, CubismDefaultParameterId.ParamArmRA, this._smoothArmR);
    this.setParamIfExists(cubism, CubismDefaultParameterId.ParamArmLB, this._smoothArmLB);
    this.setParamIfExists(cubism, CubismDefaultParameterId.ParamArmRB, this._smoothArmRB);
  }

  /** 首ロール + ブレンドシェイプ由来の顔パラメータのみ。腕は触らない。 */
  private applyCameraFaceParamsOnly(cubism: CubismModel): void {
    if (StreamingConfig.FACE_ROLL_ENABLED) {
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamAngleZ, this._smoothRollZ);
    }

    const categories = this._lastBlendCategories;
    if (!categories?.length) {
      return;
    }

    const score = (name: string): number => {
      const c = categories.find((x) => x.categoryName === name);
      return c ? c.score : 0;
    };

    const jaw =
      score('jawOpen') * StreamingConfig.MOUTH_OPEN_GATE * StreamingConfig.MOUTH_OPEN_SCALE;
    if (jaw > 0.02) {
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamMouthOpenY, jaw);
    }

    const blinkL = score('eyeBlinkLeft');
    const blinkR = score('eyeBlinkRight');
    if (blinkL > 0.05 || blinkR > 0.05) {
      const openL = clamp(1 - blinkL * StreamingConfig.EYE_BLINK_WEIGHT, 0, 1);
      const openR = clamp(1 - blinkR * StreamingConfig.EYE_BLINK_WEIGHT, 0, 1);
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamEyeLOpen, openL);
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamEyeROpen, openR);
    }

    const smile =
      (score('mouthSmileLeft') + score('mouthSmileRight')) *
      0.5 *
      StreamingConfig.SMILE_TO_MOUTH_FORM;
    if (smile > 0.04) {
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamMouthForm, smile);
    }

    const browUp = score('browInnerUp') * StreamingConfig.BROW_INNER_TO_BROW_Y;
    if (browUp > 0.03) {
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamBrowLY, browUp);
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamBrowRY, browUp);
    }

    const cheek =
      ((score('cheekSquintLeft') + score('cheekSquintRight')) / 2) * StreamingConfig.CHEEK_SQUINT_TO_CHEEK;
    if (cheek > 0.04) {
      this.setParamIfExists(cubism, CubismDefaultParameterId.ParamCheek, cheek);
    }
  }

  private setParamIfExists(cubism: CubismModel, paramId: string, value: number): void {
    const handle = CubismFramework.getIdManager().getId(paramId);
    if (cubism.getParameterIndex(handle) < 0) {
      return;
    }
    cubism.setParameterValueById(handle, value, 1.0);
  }
}
