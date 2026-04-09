/**
 * 画面下部のアクションボタン（表情・モーション）
 */

import { STREAM_ACTIONS, type StreamActionId } from './actionBindings';
import { applyStreamAction } from './actionController';

export function initActionBar(): void {
  const bar = document.createElement('div');
  bar.className = 'action-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', '表情とモーション');

  for (const a of STREAM_ACTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = a.label;
    btn.dataset.action = a.id;
    btn.addEventListener('click', () => {
      applyStreamAction(a.id as StreamActionId);
    });
    bar.appendChild(btn);
  }

  document.body.appendChild(bar);
}
