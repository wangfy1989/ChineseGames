// 苏教版一年级语文训练游戏 · 配图渲染
// renderVisual(v)：
//   v 为空返回 ''
//   { kind:'emoji', text } 返回大 emoji 居中 div
//   { kind:'char', text }  返回田字格大字 SVG/div
//   { kind:'scene', text:'🌳🐰', color } 返回 SVG 场景插图（渐变天空、太阳/云、草地；
//     小动物 emoji 换成原创手绘 SVG 小动物主角，其余 emoji 放大排在场景中）
//   { kind:'animal', animal:'rabbit' } 返回原创手绘小动物 SVG

import { animalGroup, animalSvg, animalIdOfEmoji } from './animals.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 把字符串拆成一个个字素（emoji 可能由多个码点组成，如 🧑‍🌾、⬆️）
function splitGraphemes(text) {
  const str = String(text ?? '');
  if (!str) return [];
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    try {
      const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(segmenter.segment(str), (part) => part.segment).filter((s) => s.trim() !== '');
    } catch {
      // fall through
    }
  }
  return Array.from(str).filter((s) => s.trim() !== '');
}

function renderEmoji(v) {
  const animalId = animalIdOfEmoji(String(v.text ?? '').trim());
  if (animalId) {
    return `<div class="visual visual-animal" style="display:flex;align-items:center;justify-content:center;padding:8px;">${animalSvg(animalId)}</div>`;
  }
  const text = escapeHtml(v.text ?? '');
  if (!text) return '';
  return `<div class="visual visual-emoji" role="img" aria-label="${text}" style="display:flex;align-items:center;justify-content:center;font-size:96px;line-height:1.2;text-align:center;padding:16px;">${text}</div>`;
}

function renderChar(v) {
  const chars = splitGraphemes(v.text ?? '');
  if (!chars.length) return '';
  // 每个汉字一个田字格；多个字横排
  const cells = chars
    .map((ch) => {
      const safe = escapeHtml(ch);
      return `<svg class="visual-char-cell" viewBox="0 0 100 100" width="120" height="120" role="img" aria-label="${safe}" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="96" height="96" rx="6" fill="#fffdf5" stroke="#e63946" stroke-width="3"/><line x1="50" y1="2" x2="50" y2="98" stroke="#f4a9b8" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="2" y1="50" x2="98" y2="50" stroke="#f4a9b8" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="2" y1="2" x2="98" y2="98" stroke="#f8d7dd" stroke-width="1" stroke-dasharray="4 5"/><line x1="98" y1="2" x2="2" y2="98" stroke="#f8d7dd" stroke-width="1" stroke-dasharray="4 5"/><text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="64" font-family="'KaiTi','STKaiti','Noto Serif SC',serif" fill="#222">${safe}</text></svg>`;
    })
    .join('');
  return `<div class="visual visual-char" style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:12px;">${cells}</div>`;
}

function renderScene(v) {
  const emojis = splitGraphemes(v.text ?? '');
  const color = typeof v.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.color.trim())
    ? v.color.trim()
    : '#a8dadc';
  const label = escapeHtml(v.text ?? '');

  // emoji 在草地上横排居中；数量越多字号略小，避免溢出
  const count = Math.max(emojis.length, 1);
  const fontSize = count <= 2 ? 84 : count === 3 ? 72 : count === 4 ? 60 : 48;
  const spacing = count <= 1 ? 0 : Math.min(110, 320 / (count - 1 || 1));
  const startX = 200 - (spacing * (count - 1)) / 2;
  const emojiTexts = emojis
    .map((emoji, i) => {
      const x = Math.round(startX + spacing * i);
      // 轻微上下错落，更像绘本场景
      const y = i % 2 === 0 ? 205 : 190;
      const animalId = animalIdOfEmoji(emoji);
      if (animalId) {
        // 小动物主角：原创手绘 SVG，缩放到场景里站在草地上
        const size = count <= 2 ? 128 : count === 3 ? 112 : 96;
        const scale = (size / 120).toFixed(3);
        const tx = Math.round(x - size / 2);
        const ty = Math.round(y - size / 2);
        return animalGroup(animalId, `translate(${tx} ${ty}) scale(${scale})`);
      }
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${fontSize}">${escapeHtml(emoji)}</text>`;
    })
    .join('');

  // 唯一渐变 id，避免同页多个场景互相影响（用内容长度+颜色做简单区分）
  const uid = `sky-${color.replace('#', '')}-${count}-${label.length}`;

  return `<div class="visual visual-scene" role="img" aria-label="${label}" style="display:flex;align-items:center;justify-content:center;padding:8px;"><svg viewBox="0 0 400 260" width="100%" style="max-width:520px;height:auto;display:block;border-radius:20px;" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="#eaf7ff"/></linearGradient></defs><rect x="0" y="0" width="400" height="260" fill="url(#${uid})"/><circle cx="52" cy="48" r="26" fill="#ffd93d"/><circle cx="52" cy="48" r="34" fill="#ffd93d" opacity="0.25"/><g fill="#ffffff" opacity="0.95"><ellipse cx="300" cy="46" rx="42" ry="18"/><ellipse cx="330" cy="38" rx="30" ry="16"/><ellipse cx="150" cy="34" rx="34" ry="14"/><ellipse cx="172" cy="28" rx="24" ry="12"/></g><path d="M0 190 Q100 160 200 185 T400 180 L400 260 L0 260 Z" fill="#8fd694"/><path d="M0 215 Q120 195 240 212 T400 208 L400 260 L0 260 Z" fill="#6fbf73"/><g font-size="16"><text x="36" y="238">🌸</text><text x="356" y="242">🌼</text><text x="96" y="248">🌿</text><text x="308" y="230">🌿</text></g>${emojiTexts}</svg></div>`;
}

export function renderVisual(v) {
  if (!v || typeof v !== 'object') return '';
  switch (v.kind) {
    case 'emoji':
      return renderEmoji(v);
    case 'char':
      return renderChar(v);
    case 'scene':
      return renderScene(v);
    case 'animal':
      return v.animal ? `<div class="visual visual-animal" style="display:flex;align-items:center;justify-content:center;padding:8px;">${animalSvg(v.animal)}</div>` : '';
    default:
      return '';
  }
}

export default renderVisual;
