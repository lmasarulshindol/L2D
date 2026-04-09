/**
 * アクションボタンから Live2D モデルへ反映（Expression のみ）
 */

import { LAppDelegate } from './lappdelegate';
import { LAppModel } from './lappmodel';
import { STREAM_ACTIONS, type StreamActionId } from './actionBindings';

function getCurrentModel(): LAppModel | null {
  return LAppDelegate.getInstance().getLive2DManager()?.getCurrentModel() ?? null;
}

/**
 * 現在のモデルにアクションを適用（未ロード時は何もしない）
 */
export function applyStreamAction(actionId: StreamActionId): void {
  const model = getCurrentModel();
  if (!model?.getModel()) {
    return;
  }

  const def = STREAM_ACTIONS.find((a) => a.id === actionId);
  if (!def) {
    return;
  }

  if (def.kind === 'neutral') {
    model.clearExpression();
    return;
  }

  if (def.kind === 'expression') {
    model.tryExpressionCandidates(def.candidates ?? []);
  }
}
