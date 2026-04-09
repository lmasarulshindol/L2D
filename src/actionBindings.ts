/**
 * 画面下アクションボタンと model3.json の Expression 名の対応。
 *
 * Live2D 公式: 表情は Expression（.exp3.json）の Name を `LAppModel.setExpression` で再生。
 * 参照: https://docs.live2d.com/en/cubism-sdk-manual/expression/
 *
 * カスタムモデルでは Expressions の Name を英語（Smile 等）にすることが多いので候補を列挙し、
 * 公式 Haru の F01〜F08 もフォールバックに含める。
 */

export type StreamActionId = 'neutral' | 'smile' | 'surprise' | 'cry' | 'angry';

export type StreamActionKind = 'neutral' | 'expression';

export interface StreamActionDef {
  id: StreamActionId;
  label: string;
  kind: StreamActionKind;
  /** kind === expression のとき、model に存在する名前を順に試す */
  candidates?: string[];
}

export const STREAM_ACTIONS: StreamActionDef[] = [
  { id: 'neutral', label: 'ニュートラル', kind: 'neutral' },
  {
    id: 'smile',
    label: '笑顔',
    kind: 'expression',
    candidates: [
      'Smile',
      'smile',
      '笑顔',
      'Happy',
      'happy',
      '楽しい',
      'F05',
      'F01'
    ]
  },
  {
    id: 'surprise',
    label: '驚き',
    kind: 'expression',
    candidates: [
      'Surprise',
      'surprise',
      '驚き',
      'Shock',
      'Wow',
      'F06',
      'F04'
    ]
  },
  {
    id: 'cry',
    label: '泣き顔',
    kind: 'expression',
    candidates: [
      'Sad',
      'sad',
      'Cry',
      'cry',
      '泣き',
      '涙',
      'Tear',
      'F07',
      'F02'
    ]
  },
  {
    id: 'angry',
    label: '怒り',
    kind: 'expression',
    candidates: [
      'Angry',
      'angry',
      '怒り',
      'Mad',
      'F08',
      'F03'
    ]
  }
];
