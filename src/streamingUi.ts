/**
 * 配信・カメラ追従用の簡易パネル（OBS 利用者向け）
 */

import { FaceTrackingService } from './faceTrackingService';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts?: { className?: string; text?: string }
): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (opts?.className) {
    n.className = opts.className;
  }
  if (opts?.text) {
    n.textContent = opts.text;
  }
  return n;
}

export function initStreamingPanel(): void {
  const svc = FaceTrackingService.instance;

  const panel = el('div', { className: 'streaming-panel' });
  const title = el('div', { className: 'streaming-panel__title', text: '配信・カメラ' });
  const status = el('div', { className: 'streaming-panel__status' });
  const row = el('div', { className: 'streaming-panel__row' });
  const btnStart = el('button', { text: 'カメラ開始' }) as HTMLButtonElement;
  const btnStop = el('button', { text: 'カメラ停止' }) as HTMLButtonElement;
  btnStop.disabled = true;

  const video = document.createElement('video');
  video.className = 'streaming-panel__video';
  video.playsInline = true;
  video.muted = true;
  video.setAttribute('playsinline', '');

  const hint = el('div', {
    className: 'streaming-panel__hint',
    text:
      'OBS: ウィンドウ／ブラウザキャプチャでこのタブを取り込み。ドラッグ＝画面移動・ホイール＝拡縮・ダブルクリック/Rでビューリセット。緑背景は下のチェック。'
  });

  const chromaRow = el('label', { className: 'streaming-panel__chroma' });
  const chromaCb = document.createElement('input');
  chromaCb.type = 'checkbox';
  const chromaText = document.createTextNode(' クロマキー用 緑背景');
  chromaRow.appendChild(chromaCb);
  chromaRow.appendChild(chromaText);

  chromaCb.addEventListener('change', () => {
    if (chromaCb.checked) {
      document.body.classList.add('stream-chroma-bg');
    } else {
      document.body.classList.remove('stream-chroma-bg');
    }
  });

  btnStart.addEventListener('click', async () => {
    btnStart.disabled = true;
    status.textContent = '起動中…';
    try {
      await svc.startCamera(video);
      btnStop.disabled = false;
    } catch (e) {
      status.textContent = `エラー: ${e}`;
      btnStart.disabled = false;
      return;
    }
    status.textContent = svc.statusMessage;
  });

  btnStop.addEventListener('click', () => {
    svc.stopCamera();
    btnStop.disabled = true;
    btnStart.disabled = false;
    status.textContent = svc.statusMessage;
  });

  row.appendChild(btnStart);
  row.appendChild(btnStop);
  panel.appendChild(title);
  panel.appendChild(status);
  panel.appendChild(row);
  panel.appendChild(video);
  panel.appendChild(hint);
  panel.appendChild(chromaRow);
  document.body.appendChild(panel);

  const tickStatus = (): void => {
    status.textContent = svc.statusMessage;
    requestAnimationFrame(tickStatus);
  };
  requestAnimationFrame(tickStatus);
}
