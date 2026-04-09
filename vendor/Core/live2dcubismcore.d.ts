/**
 * Live2D Cubism Core のビルド用スタブ。
 * 厳密な型は公式 SDK の live2dcubismcore.d.ts に差し替えてください。
 */

declare namespace Live2DCubismCore {
  type csmLogFunction = (...args: unknown[]) => void;
  type csmParameterType = number;

  const Logging: {
    csmSetLogFunction(handler: csmLogFunction | null): void;
    csmGetLogFunction(): csmLogFunction | null;
  };

  const Memory: {
    initializeAmountOfMemory(size: number): void;
  };

  const Version: {
    csmGetVersion(): number;
    csmGetMocVersion(buffer: ArrayBuffer): number;
    csmGetLatestMocVersion(): number;
  };

  const Utils: {
    hasIsDoubleSidedBit(flags: number): boolean;
    hasVertexPositionsDidChangeBit(flags: number): boolean;
    hasBlendAdditiveBit(flags: number): boolean;
    hasBlendMultiplicativeBit(flags: number): boolean;
    hasIsInvertedMaskBit(flags: number): boolean;
    hasIsVisibleBit(flags: number): boolean;
    hasVisibilityDidChangeBit(flags: number): boolean;
    hasOpacityDidChangeBit(flags: number): boolean;
    hasRenderOrderDidChangeBit(flags: number): boolean;
    hasBlendColorDidChangeBit(flags: number): boolean;
  };

  class Moc {
    static fromArrayBuffer(buffer: ArrayBuffer): Moc;
    _release(): void;
    /** Core 実装では 0/1 の数値を返す */
    hasMocConsistency(buffer: ArrayBuffer): number;
  }

  class Model {
    static fromMoc(moc: Moc): Model;
    [key: string]: any;
  }

  const ColorBlendType_Normal: number;
  const ColorBlendType_AddGlow: number;
  const ColorBlendType_Add: number;
  const ColorBlendType_Darken: number;
  const ColorBlendType_Multiply: number;
  const ColorBlendType_ColorBurn: number;
  const ColorBlendType_LinearBurn: number;
  const ColorBlendType_Lighten: number;
  const ColorBlendType_Screen: number;
  const ColorBlendType_ColorDodge: number;
  const ColorBlendType_Overlay: number;
  const ColorBlendType_SoftLight: number;
  const ColorBlendType_HardLight: number;
  const ColorBlendType_LinearLight: number;
  const ColorBlendType_Hue: number;
  const ColorBlendType_Color: number;
  const ColorBlendType_AddCompatible: number;
  const ColorBlendType_MultiplyCompatible: number;
}
