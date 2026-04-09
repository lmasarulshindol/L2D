/**
 * Copyright(c) Live2D Inc. All rights reserved.
 *
 * Use of this source code is governed by the Live2D Open Software license
 * that can be found at https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html.
 */

import { CubismMatrix44 } from '@framework/math/cubismmatrix44';
import { CubismViewMatrix } from '@framework/math/cubismviewmatrix';

import { FaceTrackingService } from './faceTrackingService';
import * as LAppDefine from './lappdefine';
import { LAppPal } from './lapppal';
import { LAppSprite } from './lappsprite';
import { TextureInfo } from './lapptexturemanager';
import { TouchManager } from './touchmanager';
import { LAppSubdelegate } from './lappsubdelegate';

/**
 * 描画クラス。
 */
export class LAppView {
  /**
   * コンストラクタ
   */
  public constructor() {
    this._programId = null;
    this._back = null;
    this._gear = null;

    // タッチ関係のイベント管理
    this._touchManager = new TouchManager();

    // デバイス座標からスクリーン座標に変換するための
    this._deviceToScreen = new CubismMatrix44();

    // 画面の表示の拡大縮小や移動の変換を行う行列
    this._viewMatrix = new CubismViewMatrix();
  }

  /**
   * 初期化する。
   */
  public initialize(subdelegate: LAppSubdelegate): void {
    this._subdelegate = subdelegate;
    this._setupScreenMatrices();
  }

  /**
   * ビュー行列・デバイス→スクリーン行列を初期状態に戻す（ダブルクリック / キー R など）
   */
  public resetViewTransform(): void {
    if (!this._subdelegate) {
      return;
    }
    this._setupScreenMatrices();
  }

  /**
   * キャンバス中心を軸にキーボードズーム
   */
  public zoomFromKeyboard(zoomIn: boolean): void {
    if (!this._viewMatrix || !this._subdelegate) {
      return;
    }
    const step = LAppDefine.ViewKeyboardZoomStep;
    const factor = zoomIn ? step : 1.0 / step;
    const { width, height } = this._subdelegate.getCanvas();
    const vx = this.transformViewX(width * 0.5);
    const vy = this.transformViewY(height * 0.5);
    this._viewMatrix.adjustScale(vx, vy, factor);
  }

  private _setupScreenMatrices(): void {
    const subdelegate = this._subdelegate;
    const { width, height } = subdelegate.getCanvas();

    this._viewMatrix = new CubismViewMatrix();

    const ratio: number = width / height;
    const left: number = -ratio;
    const right: number = ratio;
    const bottom: number = LAppDefine.ViewLogicalLeft;
    const top: number = LAppDefine.ViewLogicalRight;

    this._viewMatrix.setScreenRect(left, right, bottom, top);
    this._viewMatrix.scale(LAppDefine.ViewScale, LAppDefine.ViewScale);

    this._deviceToScreen.loadIdentity();
    if (width > height) {
      const screenW: number = Math.abs(right - left);
      this._deviceToScreen.scaleRelative(screenW / width, -screenW / width);
    } else {
      const screenH: number = Math.abs(top - bottom);
      this._deviceToScreen.scaleRelative(screenH / height, -screenH / height);
    }
    this._deviceToScreen.translateRelative(-width * 0.5, -height * 0.5);

    this._viewMatrix.setMaxScale(LAppDefine.ViewMaxScale);
    this._viewMatrix.setMinScale(LAppDefine.ViewMinScale);

    this._viewMatrix.setMaxScreenRect(
      LAppDefine.ViewLogicalMaxLeft,
      LAppDefine.ViewLogicalMaxRight,
      LAppDefine.ViewLogicalMaxBottom,
      LAppDefine.ViewLogicalMaxTop
    );
  }

  /**
   * 解放する
   */
  public release(): void {
    this._viewMatrix = null;
    this._touchManager = null;
    this._deviceToScreen = null;

    this._gear.release();
    this._gear = null;

    this._back.release();
    this._back = null;

    this._subdelegate.getGlManager().getGl().deleteProgram(this._programId);
    this._programId = null;
  }

  /**
   * 描画する。
   */
  public render(): void {
    this._subdelegate.getGlManager().getGl().useProgram(this._programId);

    const chroma =
      typeof document !== 'undefined' &&
      document.body.classList.contains('stream-chroma-bg');
    if (this._back && !chroma) {
      this._back.render(this._programId);
    }
    if (this._gear && !chroma) {
      this._gear.render(this._programId);
    }

    this._subdelegate.getGlManager().getGl().flush();

    const lapplive2dmanager = this._subdelegate.getLive2DManager();
    if (lapplive2dmanager != null) {
      lapplive2dmanager.setViewMatrix(this._viewMatrix);

      lapplive2dmanager.onUpdate();
    }
  }

  /**
   * 画像の初期化を行う。
   */
  public initializeSprite(): void {
    const width: number = this._subdelegate.getCanvas().width;
    const height: number = this._subdelegate.getCanvas().height;
    const textureManager = this._subdelegate.getTextureManager();
    const resourcesPath = LAppDefine.ResourcesPath;

    let imageName = '';

    // 背景画像初期化
    imageName = LAppDefine.BackImageName;

    // 非同期なのでコールバック関数を作成
    const initBackGroundTexture = (textureInfo: TextureInfo): void => {
      const x: number = width * 0.5;
      const y: number = height * 0.5;

      const fheight = height * 0.95;
      const ratio = fheight / textureInfo.height;
      const fwidth = textureInfo.width * ratio;
      this._back = new LAppSprite(x, y, fwidth, fheight, textureInfo.id);
      this._back.setSubdelegate(this._subdelegate);
    };

    textureManager.createTextureFromPngFile(
      resourcesPath + imageName,
      false,
      initBackGroundTexture
    );

    // 歯車画像初期化
    imageName = LAppDefine.GearImageName;
    const initGearTexture = (textureInfo: TextureInfo): void => {
      const x = width - textureInfo.width * 0.5;
      const y = height - textureInfo.height * 0.5;
      const fwidth = textureInfo.width;
      const fheight = textureInfo.height;
      this._gear = new LAppSprite(x, y, fwidth, fheight, textureInfo.id);
      this._gear.setSubdelegate(this._subdelegate);
    };

    textureManager.createTextureFromPngFile(
      resourcesPath + imageName,
      false,
      initGearTexture
    );

    // シェーダーを作成
    if (this._programId == null) {
      this._programId = this._subdelegate.createShader();
    }
  }

  /**
   * タッチされた時に呼ばれる。
   *
   * @param pointX スクリーンX座標
   * @param pointY スクリーンY座標
   */
  public onTouchesBegan(pointX: number, pointY: number): void {
    this._touchManager.touchesBegan(
      pointX * window.devicePixelRatio,
      pointY * window.devicePixelRatio
    );
  }

  /**
   * タッチしているときにポインタが動いたら呼ばれる。
   *
   * @param pointX スクリーンX座標
   * @param pointY スクリーンY座標
   */
  public onTouchesMoved(pointX: number, pointY: number, ev: PointerEvent): void {
    const posX = pointX * window.devicePixelRatio;
    const posY = pointY * window.devicePixelRatio;

    const lapplive2dmanager = this._subdelegate.getLive2DManager();

    const prevDevX = this._touchManager.getX();
    const prevDevY = this._touchManager.getY();

    this._touchManager.touchesMoved(posX, posY);

    const cameraLook = FaceTrackingService.instance.cameraControlsLook;

    let useLook = false;
    if (!cameraLook) {
      if (LAppDefine.ViewLookDragUsesAltKey) {
        useLook = ev.altKey;
      } else {
        useLook = !ev.shiftKey;
      }
    }

    if (useLook) {
      const viewX = this.transformViewX(this._touchManager.getX());
      const viewY = this.transformViewY(this._touchManager.getY());
      lapplive2dmanager.onDrag(viewX, viewY);
      return;
    }

    if (
      LAppDefine.ViewPanEnabled &&
      (ev.pointerType === 'touch' || ev.buttons !== 0)
    ) {
      const vx0 = this.transformViewX(prevDevX);
      const vy0 = this.transformViewY(prevDevY);
      const vx1 = this.transformViewX(this._touchManager.getX());
      const vy1 = this.transformViewY(this._touchManager.getY());
      this._viewMatrix.adjustTranslate(vx1 - vx0, vy1 - vy0);
    }
  }

  /**
   * ホイール: 縦＝拡大縮小、横優先＝ビュー左右パン（トラックパッドの横スワイプ等）
   */
  public onWheel(e: WheelEvent, localDeviceX: number, localDeviceY: number): void {
    if (!this._viewMatrix) {
      return;
    }
    let dx = e.deltaX;
    let dy = e.deltaY;
    const dm = e.deltaMode;
    if (dm === 1) {
      dx *= 16;
      dy *= 16;
    } else if (dm === 2) {
      dx *= 120;
      dy *= 120;
    }

    if (Math.abs(dx) > 0.5 && Math.abs(dx) >= Math.abs(dy)) {
      this._viewMatrix.adjustTranslate(
        -dx * LAppDefine.ViewWheelPanHorizontalSensitivity,
        0
      );
      e.preventDefault();
      return;
    }

    if (dy === 0) {
      return;
    }
    const vx = this.transformViewX(localDeviceX);
    const vy = this.transformViewY(localDeviceY);
    const sens = LAppDefine.ViewWheelScaleSensitivity;
    let factor = 1.0 - dy * sens;
    factor = Math.max(0.92, Math.min(1.08, factor));
    this._viewMatrix.adjustScale(vx, vy, factor);
    e.preventDefault();
  }

  /**
   * タッチが終了したら呼ばれる。
   *
   * @param pointX スクリーンX座標
   * @param pointY スクリーンY座標
   */
  public onTouchesEnded(pointX: number, pointY: number): void {
    const posX = pointX * window.devicePixelRatio;
    const posY = pointY * window.devicePixelRatio;

    const lapplive2dmanager = this._subdelegate.getLive2DManager();

    // タッチ終了
    lapplive2dmanager.onDrag(0.0, 0.0);

    const x: number = this.transformViewX(posX);
    const y: number = this.transformViewY(posY);

    const travel = this._touchManager.getFlickDistance();
    const isTap = travel < LAppDefine.ViewTapMoveThreshold;

    if (LAppDefine.DebugTouchLogEnable) {
      LAppPal.printMessage(`[APP]touchesEnded x: ${x} y: ${y}`);
    }

    if (isTap) {
      lapplive2dmanager.onTap(x, y);
      if (this._gear != null && this._gear.isHit(posX, posY)) {
        lapplive2dmanager.nextScene();
      }
    }
  }

  /**
   * X座標をView座標に変換する。
   *
   * @param deviceX デバイスX座標
   */
  public transformViewX(deviceX: number): number {
    const screenX: number = this._deviceToScreen.transformX(deviceX); // 論理座標変換した座標を取得。
    return this._viewMatrix.invertTransformX(screenX); // 拡大、縮小、移動後の値。
  }

  /**
   * Y座標をView座標に変換する。
   *
   * @param deviceY デバイスY座標
   */
  public transformViewY(deviceY: number): number {
    const screenY: number = this._deviceToScreen.transformY(deviceY); // 論理座標変換した座標を取得。
    return this._viewMatrix.invertTransformY(screenY);
  }

  /**
   * X座標をScreen座標に変換する。
   * @param deviceX デバイスX座標
   */
  public transformScreenX(deviceX: number): number {
    return this._deviceToScreen.transformX(deviceX);
  }

  /**
   * Y座標をScreen座標に変換する。
   *
   * @param deviceY デバイスY座標
   */
  public transformScreenY(deviceY: number): number {
    return this._deviceToScreen.transformY(deviceY);
  }

  _touchManager: TouchManager; // タッチマネージャー
  _deviceToScreen: CubismMatrix44; // デバイスからスクリーンへの行列
  _viewMatrix: CubismViewMatrix; // viewMatrix
  _programId: WebGLProgram; // シェーダID
  _back: LAppSprite; // 背景画像
  _gear: LAppSprite; // ギア画像
  _changeModel: boolean; // モデル切り替えフラグ
  _isClick: boolean; // クリック中
  private _subdelegate: LAppSubdelegate;
}
