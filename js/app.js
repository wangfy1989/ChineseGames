// 语文大冒险主程序：首页 / 闯关地图 / 绘本馆 / 错题本 / 模拟试卷 / 家长报告。
import {
  GRADES, LEVELS, levelsOfGrade, levelById, makeRng, makeLevelQuestions,
  makeSimilar, makeExam, validateAnswer, slotTypesOf, partsToString, optionsNoPinyin,
} from './questions.js';
import { STORIES, storyById } from './stories.js';
import { animalSvg, animalIdOfEmoji } from './animals.js';
import { annotate, esc } from './pinyin.js';
import { renderVisual } from './visuals.js';
import {
  BADGES, loadState, saveState, resetState, doCheckin, checkBadges, titleOf,
  chestStatus, openChest,
} from './store.js';

const app = document.getElementById('app');
let state = loadState();
let view = 'home';
let session = null;      // 闯关/重练会话
let examSession = null;  // 试卷会话
let examResult = null;
let mistakeFilter = { grade: 'all', status: 'pending', type: 'all' };
let examSetup = { grade: 1, scope: 'all', mode: 'quiz' };
let storySession = null; // 绘本阅读会话
let toastTimer = null;
let openingChest = null; // 正在开箱动画的年级，防重复点击

const APP_VERSION = 'v3 · 2026-12-27';
const py = (t) => annotate(t, state.settings.pinyin);
const save = () => saveState(state);

// ---------- 音效（WebAudio 合成，无外部文件） ----------
let audioCtx = null;
function ensureAudio() {
  if (state.settings.sound === false) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, delay = 0, dur = 0.18, type = 'sine', vol = 0.16, glideTo = null) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function playSound(name) {
  if (state.settings.sound === false) return;
  if (name === 'correct') {          // 清脆上行叮咚 E6→A6 + 星星闪烁
    tone(1318.5, 0, 0.22, 'sine', 0.18);
    tone(1760, 0.11, 0.3, 'sine', 0.18);
    tone(2637, 0.24, 0.16, 'triangle', 0.07);
    tone(3520, 0.34, 0.14, 'triangle', 0.05);
  } else if (name === 'wrong') {     // 温和低音，不吓孩子
    tone(262, 0, 0.22, 'sine', 0.1, 196);
  } else if (name === 'click') {
    tone(740, 0, 0.06, 'triangle', 0.05);
  } else if (name === 'coin') {
    tone(1568, 0, 0.1, 'square', 0.045);
    tone(2093, 0.08, 0.2, 'square', 0.045);
  } else if (name === 'chest') {     // 开箱：低沉吱呀 + 盖子弹开
    tone(196, 0, 0.35, 'sawtooth', 0.05, 98);
    tone(523.25, 0.32, 0.18, 'triangle', 0.12);
    tone(783.99, 0.44, 0.24, 'triangle', 0.12);
  } else if (name === 'diamond') {   // 钻石叮当声
    [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.1));
    tone(5274, 0.4, 0.3, 'sine', 0.06);
  } else if (name === 'levelup') {   // 通关小旋律
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.13, 0.26, 'triangle', 0.14));
    tone(1318.5, 0.56, 0.4, 'sine', 0.14);
  }
}

// 听音题真人发音：Audio-CMN 真人录制音节（CC BY-SA 4.0，Chen Wang / Hugo Pierre Lopez）
// https://github.com/hugolpz/audio-cmn
const PINYIN_AUDIO_BASE = 'https://raw.githubusercontent.com/hugolpz/audio-cmn/master/64k/syllabs/cmn-';
// 声母/韵母/整体认读教学代表音（课本代表字读音）
const PINYIN_TEACHING_AUDIO = {
  b:'bo1',p:'po1',m:'mo1',f:'fo2',d:'de2',t:'te4',n:'ne4',l:'le4',
  g:'ge1',k:'ke1',h:'he1',j:'ji1',q:'qi1',x:'xi1',z:'zi1',c:'ci2',s:'si1',
  zh:'zhi1',ch:'chi1',sh:'shi1',r:'ri4',y:'yi1',w:'wu1',
  a:'a1',o:'o1',e:'e2',i:'yi1',u:'wu1','ü':'yu1',
  ai:'ai1',ei:'ei1',ui:'wei1',ao:'ao1',ou:'ou1',iu:'you1',ie:'ye1','üe':'yue1',er:'er3',
  an:'an1',en:'en1',in:'yin1',un:'wen1','ün':'yun1',ang:'ang2',eng:'eng1',ing:'ying1',ong:'weng1',
  zhi:'zhi1',chi:'chi1',shi:'shi1',ri:'ri4',zi:'zi1',ci:'ci1',si:'si1',
  yi:'yi1',wu:'wu1',yu:'yu1',ye:'ye1',yue:'yue1',yuan:'yuan1',yin:'yin1',yun:'yun1',ying:'ying1',
};
const TONE_MARKS = {'ā':'a1','á':'a2','ǎ':'a3','à':'a4','ē':'e1','é':'e2','ě':'e3','è':'e4','ī':'i1','í':'i2','ǐ':'i3','ì':'i4','ō':'o1','ó':'o2','ǒ':'o3','ò':'o4','ū':'u1','ú':'u2','ǔ':'u3','ù':'u4','ǖ':'v1','ǘ':'v2','ǚ':'v3','ǜ':'v4'};
// 带声调拼音 -> 音频文件名音节（如 mā->ma1，shuǐ->shui3，yú->yu2，xīng->xing1）
function pinyinToAudioSyllable(py) {
  let tone = '';
  let out = '';
  for (const ch of String(py || '').trim().toLowerCase()) {
    if (TONE_MARKS[ch]) { out += TONE_MARKS[ch][0]; tone = TONE_MARKS[ch][1]; }
    else if (ch === 'ü') out += 'v';
    else out += ch;
  }
  out = out.replace(/[^a-zv]/g, '');
  if (!out) return '';
  // j/q/x/y 后 v 写回 u（ju/qu/xu/yu 音频文件用 u）
  if (/^[jqxy]v/.test(out)) out = out.replace('v', 'u');
  return out + (tone || '1');
}
let pinyinAudioEl = null;
function playPinyinAudio(syllable) {
  const file = PINYIN_TEACHING_AUDIO[syllable] || syllable;
  if (!file) { toast('这个音暂时没有真人发音，请看拼音读一读。'); return; }
  try {
    if (pinyinAudioEl) { pinyinAudioEl.pause(); }
    pinyinAudioEl = new Audio(PINYIN_AUDIO_BASE + file + '.mp3');
    pinyinAudioEl.onerror = () => toast('真人发音没加载出来，检查网络后再点一次。');
    const p = pinyinAudioEl.play();
    if (p && p.catch) p.catch(() => toast('真人发音没播放成功，再点一次试试。'));
  } catch { toast('真人发音没播放成功，再点一次试试。'); }
}
// 听一听：从题目 audio 文案中取带声调拼音，播放真人音节；无拼音时按教学代表音
function speakText(text) {
  const m = String(text || '').match(/[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+/i);
  if (m) { playPinyinAudio(pinyinToAudioSyllable(m[0])); return; }
  toast('这个音暂时没有真人发音，请看题目想一想。');
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.innerHTML = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function awardBadges() {
  const fresh = checkBadges(state, LEVELS);
  if (fresh.length) {
    toast(fresh.map((b) => `${b.icon} 解锁徽章「${b.name}」`).join('<br>'));
  }
  return fresh;
}

function addCoins(n) {
  state.coins += n;
  if (n > 0) state.totalCoinsEarned += n;
}

function recordMastery(q, ok) {
  const m = state.mastery[q.knowledge] || { right: 0, total: 0 };
  m.total += 1;
  if (ok) m.right += 1;
  state.mastery[q.knowledge] = m;
}

function userAnswerText(q, user) {
  if (q.type === 'choice') return user ? String(user) : '（未作答）';
  const values = user || [];
  if (!values.some((v) => v)) return '（未作答）';
  return partsToString(q.parts || [], values);
}

function addMistake(q, user) {
  const text = userAnswerText(q, user);
  const exist = state.mistakes.find((m) =>
    m.status === 'pending' && m.question.stem === q.stem && m.question.answerText === q.answerText);
  if (exist) {
    exist.count += 1;
    exist.userAnswer = text;
    exist.updatedAt = Date.now();
    return exist;
  }
  const m = {
    id: `m${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    question: q, userAnswer: text, status: 'pending', count: 1,
    createdAt: Date.now(), updatedAt: Date.now(),
  };
  state.mistakes.unshift(m);
  return m;
}

// ---------- 通用组件 ----------
// 吉祥物小白兔「算算」：长耳朵粉内耳、圆脸、腮红、门牙，SVG 手绘可爱风
function bunnySvg(cls = '') {
  return `<svg class="bunny-svg ${cls}" viewBox="0 0 120 124" aria-hidden="true" focusable="false">
    <g class="bunny-ear ear-l">
      <ellipse cx="41" cy="30" rx="11.5" ry="29" transform="rotate(-9 41 30)" fill="#ffffff" stroke="#ecd3dc" stroke-width="2.5"/>
      <ellipse cx="41" cy="33" rx="5.5" ry="19" transform="rotate(-9 41 33)" fill="#ffb7c9"/>
    </g>
    <g class="bunny-ear ear-r">
      <ellipse cx="79" cy="30" rx="11.5" ry="29" transform="rotate(9 79 30)" fill="#ffffff" stroke="#ecd3dc" stroke-width="2.5"/>
      <ellipse cx="79" cy="33" rx="5.5" ry="19" transform="rotate(9 79 33)" fill="#ffb7c9"/>
    </g>
    <ellipse cx="60" cy="82" rx="35" ry="31" fill="#ffffff" stroke="#ecd3dc" stroke-width="2.5"/>
    <ellipse cx="35" cy="92" rx="7.5" ry="4.8" fill="#ffc2d1" opacity="0.95"/>
    <ellipse cx="85" cy="92" rx="7.5" ry="4.8" fill="#ffc2d1" opacity="0.95"/>
    <circle cx="48" cy="78" r="4.2" fill="#3a2e39"/>
    <circle cx="72" cy="78" r="4.2" fill="#3a2e39"/>
    <circle cx="49.5" cy="76.5" r="1.4" fill="#ffffff"/>
    <circle cx="73.5" cy="76.5" r="1.4" fill="#ffffff"/>
    <ellipse cx="60" cy="87" rx="4.2" ry="3.1" fill="#ff8fab"/>
    <path d="M60 90 Q60 95 54 95 M60 90 Q60 95 66 95" stroke="#c97b92" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <rect x="54" y="95" width="12" height="9.5" rx="2.5" fill="#ffffff" stroke="#e5cdd6" stroke-width="1.8"/>
    <line x1="60" y1="95" x2="60" y2="104.5" stroke="#e5cdd6" stroke-width="1.8"/>
    <g class="bunny-bow">
      <path d="M88 52 L102 44 L102 60 Z" fill="#ff8fab"/>
      <path d="M88 52 L74 44 L74 60 Z" fill="#ffa4bc"/>
      <circle cx="88" cy="52" r="4.6" fill="#ff6b93"/>
    </g>
  </svg>`;
}

function header() {
  return `<header class="topbar">
    <button class="logo" data-action="go" data-view="home">${bunnySvg('logo-bunny')} 语文大冒险</button>
    <div class="stats">
      <span title="金币">💰 ${state.coins}</span>
      <span title="钻石">💎 ${state.diamonds || 0}</span>
      <span title="星星">⭐ ${state.stars}</span>
      <span title="连对">🔥 ${state.streak}</span>
    </div>
    <div class="top-actions">
      <button class="chip-btn ${state.settings.pinyin ? 'on' : ''}" data-action="toggle-pinyin" title="拼音开关">拼</button>
      <button class="chip-btn ${state.settings.countdown ? 'on' : ''}" data-action="toggle-countdown" title="倒计时开关">⏰</button>
      <button class="chip-btn ${state.settings.sound !== false ? 'on' : ''}" data-action="toggle-sound" title="音效开关">${state.settings.sound !== false ? '🔊' : '🔇'}</button>
      <button class="chip-btn" data-action="go" data-view="parent">家长</button>
    </div>
  </header>`;
}

function slotButton(value, type, idx, active) {
  return `<button type="button" class="slot ${type} ${idx === active ? 'active' : ''} ${value ? 'filled' : ''}"
    data-action="slot" data-idx="${idx}" aria-label="选字框">${esc(value || '')}</button>`;
}

// 答题区：选择题按钮，或选字填空（方框 + 大按钮选字，不用系统键盘）
// 看拼音/听音选汉字等识字题：选项与选字区强制不标拼音（不受拼音开关影响），
// 否则选项上的拼音与题干拼音/读音相同，孩子对拼音就能选，不考察识字。
// 闯关、错题重练、模拟试卷共用本函数，同步生效；旧错题无标记字段时按题干判定。
function answerArea(q, values, active, selected) {
  const optionPy = optionsNoPinyin(q) ? (t) => annotate(t, false) : py;
  if (q.type === 'choice') {
    return `<div class="options">${q.options.map((o) =>
      `<button type="button" class="option ${String(o).length > 6 ? 'long' : ''} ${selected === o ? 'selected' : ''}"
        data-action="choice" data-value="${esc(o)}">${optionPy(o)}</button>`).join('')}</div>`;
  }
  let idx = 0;
  const expr = `<div class="expr">${q.parts.map((p) => {
    if (!p.slot) return `<span class="expr-text">${py(p.t)}</span>`;
    const i = idx++;
    return slotButton(values[i] || '', 'word', i, active);
  }).join('')}</div>`;
  const keypad = `<div class="keypad word">
    <div class="keypad-label">● 点方框，再从下面选字填进去</div>
    <div class="keys word-keys">${(q.wordBank || []).map((k) =>
      `<button type="button" class="key word-key" data-action="key" data-key="${esc(k)}">${optionPy(k)}</button>`).join('')}</div>
  </div>`;
  return `${expr}${keypad}`;
}

// 题目展示拆分：短算式做大字 display，文字题做 prompt
function promptAndDisplay(q) {
  const stem = String(q.stem || '');
  const display = String(q.display || '');
  return { prompt: stem, display, displayLong: display.length > 14 };
}

const TYPE_LABEL = { choice: '选择题', fill: '选字填空' };

// 答对庆祝：绿色圆形徽章 + SVG 白色 ✔ 一笔画 + 星星/彩带粒子散开（纯装饰，不挡点击）
// 直接 append 到 body 的 fixed overlay，不依赖整页重渲染，倒计时/反馈重渲染都不会打断它
function correctCelebration() {
  const colors = ['#ffc93c', '#ff7a45', '#4dabf7', '#58b368', '#ff8fab', '#9775fa'];
  const particles = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.18 : -0.1);
    const dist = 104 + (i % 3) * 26;
    const x = Math.round(Math.cos(angle) * dist);
    const y = Math.round(Math.sin(angle) * dist * 0.82);
    const shape = i % 3 === 0 ? 'star' : i % 3 === 1 ? 'dot' : 'ribbon';
    return `<span class="celebrate-particle ${shape}" style="--x:${x}px;--y:${y}px;--r:${i * 47}deg;--c:${colors[i % colors.length]};--d:${(i % 4) * 0.045}s"></span>`;
  }).join('');
  return `<div class="correct-celebration correct-overlay" aria-hidden="true">
    <div class="celebrate-badge">
      <svg class="check-svg" viewBox="0 0 100 100" focusable="false">
        <path class="check-path" d="M28 53 L44 69 L74 34" fill="none" stroke="#fff"
          stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>
    ${particles}
  </div>`;
}

// 时序：中央大√停留 800ms → 缩小飞向气泡落点 700ms → 落定显示气泡小✔
const CHECK_HOLD_MS = 800;
const CHECK_FLY_MS = 700;

function landCheckBadge() {
  if (session?.feedback?.ok) session.feedback.checkLanded = true;
  if (storySession?.feedback?.ok) storySession.feedback.checkLanded = true;
  document.querySelector('.check-landing')?.classList.add('landed');
}

function showCorrectOverlay() {
  document.querySelectorAll('.correct-overlay').forEach((el) => el.remove());
  // 减少动态：不飞，直接在气泡里显示小✔
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    setTimeout(landCheckBadge, 0);
    return;
  }
  const holder = document.createElement('div');
  holder.innerHTML = correctCelebration();
  const overlay = holder.firstElementChild;
  document.body.appendChild(overlay);
  const badge = overlay.querySelector('.celebrate-badge');

  const fly = () => {
    const landing = document.querySelector('.check-landing');
    if (!landing || !badge.isConnected) { landCheckBadge(); overlay.remove(); return; }
    // 气泡不在视口内时先平滑滚过去，再重新计算落点
    const lr0 = landing.getBoundingClientRect();
    if (lr0.bottom < 0 || lr0.top > window.innerHeight) {
      landing.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(fly, 380);
      return;
    }
    const br = badge.getBoundingClientRect();
    const lr = landing.getBoundingClientRect();
    const dx = (lr.left + lr.width / 2) - (br.left + br.width / 2);
    const dy = (lr.top + lr.height / 2) - (br.top + br.height / 2);
    const endScale = lr.width / br.width; // 180px → 约36px
    badge.style.animation = 'none'; // 结束入场动画，交给飞行 transform
    badge.animate([
      { transform: 'translate(0, 0) scale(1)' },
      // 中点抬高形成弧线
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(${(1 + endScale) / 2})`, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${endScale})` },
    ], { duration: CHECK_FLY_MS, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(() => { landCheckBadge(); overlay.remove(); }, CHECK_FLY_MS);
  };
  setTimeout(fly, CHECK_HOLD_MS);
}

function questionCard(q, parts = {}) {
  const { answer = '', hint = '', feedback = '', actions = '', coins = null } = parts;
  const { prompt, display, displayLong } = promptAndDisplay(q);
  const visual = renderVisual(q.visual);
  return `<section class="card question-card">
    <div class="q-meta"><span class="tag">${py(q.knowledge)}</span>
      <span class="tag light">${TYPE_LABEL[q.type] || '题目'}</span>
      ${coins !== null ? `<span class="tag coin">💰 本题 ${coins} 金币</span>` : ''}</div>
    <p class="q-prompt ${prompt.length > 26 ? 'long' : ''}">${py(prompt)}</p>
    ${q.audio ? `<div class="audio-row"><button type="button" class="btn audio-btn" data-action="speak" data-text="${esc(q.audio)}" aria-label="点喇叭听一听">🔊 听一听</button></div>` : ''}
    ${visual ? `<div class="visual-wrap">${visual}</div>` : ''}
    ${display ? `<div class="q-display ${displayLong ? 'long' : ''}">${esc(display)}</div>` : ''}
    <div class="answer-area">${answer}</div>
    ${hint}
    ${feedback}
    ${actions}
  </section>`;
}

// 小白兔算算气泡（鼓励 / 判定结果；解析默认不显示，点「看解析」才展开）
function bunnyBubble(html, mood = '') {
  return `<div class="bunny-row ${mood}">
    <span class="bunny-face" aria-hidden="true">${bunnySvg()}</span>
    <div class="speech">${html}</div>
  </div>`;
}


// 地图宝箱：locked 上锁 / ready 可开 / opening 开箱动画 / opened 已打开
function chestSvg(st, opening) {
  const open = !!st.opened || opening;
  return `<svg class="chest-svg ${st.opened ? 'opened' : opening ? 'opening' : st.unlocked ? 'ready' : 'locked'}"
      viewBox="0 0 180 140" aria-hidden="true" focusable="false">
    <g class="chest-rays">
      ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
        `<line x1="90" y1="52" x2="${90 + Math.round(58 * Math.cos(a * Math.PI / 180))}" y2="${52 + Math.round(58 * Math.sin(a * Math.PI / 180))}" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/>`).join('')}
    </g>
    <g class="chest-gems">
      <path d="M62 58 L74 40 L86 58 L74 72 Z" fill="#4dabf7" stroke="#1971c2" stroke-width="2"/>
      <path d="M92 56 L106 36 L120 56 L106 72 Z" fill="#66d9e8" stroke="#1971c2" stroke-width="2"/>
      <path d="M76 62 L88 46 L100 62 L88 76 Z" fill="#a5d8ff" stroke="#1971c2" stroke-width="2"/>
    </g>
    <g class="chest-lid">
      <path d="M28 66 Q28 30 90 30 Q152 30 152 66 Z" fill="#a9743f" stroke="#7c4a21" stroke-width="3"/>
      <rect x="28" y="58" width="124" height="10" fill="#8a5a2b"/>
      <rect x="80" y="31" width="20" height="37" fill="#ffc93c" stroke="#e8a100" stroke-width="2"/>
    </g>
    <rect x="28" y="66" width="124" height="58" rx="8" fill="#c07f45" stroke="#7c4a21" stroke-width="3"/>
    <rect x="28" y="66" width="124" height="10" fill="#8a5a2b"/>
    <rect x="80" y="66" width="20" height="58" fill="#ffc93c" stroke="#e8a100" stroke-width="2"/>
    ${open ? '' : `<g class="chest-lock">
      <path d="M78 82 v-8 a12 12 0 0 1 24 0 v8" fill="none" stroke="#868e96" stroke-width="6"/>
      <rect x="72" y="80" width="36" height="30" rx="7" fill="#ffd43b" stroke="#e8a100" stroke-width="3"/>
      <circle cx="90" cy="92" r="5" fill="#7c4a21"/>
      <rect x="87.5" y="92" width="5" height="9" fill="#7c4a21"/>
    </g>`}
  </svg>`;
}

function chestZone(g) {
  const st = chestStatus(state, LEVELS, g.grade);
  const opening = openingChest === g.grade;
  const label = st.opened
    ? `宝箱已打开，得到 💎 ${st.opened.diamonds} 颗钻石`
    : opening ? '宝箱打开啦……'
    : st.unlocked ? `全部通关！点我打开宝箱，里面有 💎 ${st.reward} 颗钻石`
    : `宝箱上锁啦，还差 ${st.remaining} 关通关就能打开`;
  return `<div class="chest-zone">
    <button class="chest-btn ${st.opened ? 'opened' : st.unlocked ? 'ready' : 'locked'}"
      data-action="open-chest" data-grade="${g.grade}"
      aria-label="${g.semester}${g.world}宝箱：${esc(label)}">
      ${chestSvg(st, opening)}
      <span class="chest-label">${st.opened ? '✅ 已打开' : st.unlocked ? '🎁 打开宝箱' : `🔒 还差 ${st.remaining} 关`}</span>
      <span class="chest-sub">${esc(label)}</span>
    </button>
  </div>`;
}

// 开箱庆祝：小白兔开心跳 + 钻石飞出
function showChestCelebration(diamonds) {
  document.querySelectorAll('.chest-overlay').forEach((el) => el.remove());
  const gems = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    const dist = 110 + (i % 3) * 34;
    return `<span class="chest-gem-fly" style="--x:${Math.round(Math.cos(angle) * dist)}px;--y:${Math.round(Math.sin(angle) * dist * 0.8)}px;--d:${(i % 4) * 0.06}s">💎</span>`;
  }).join('');
  const holder = document.createElement('div');
  holder.innerHTML = `<div class="chest-overlay" aria-hidden="true">
    <div class="chest-celebrate">${bunnySvg('celebrate-bunny')}
      <div class="chest-celebrate-text">💎 +${diamonds} 颗钻石！</div>${gems}
    </div></div>`;
  const overlay = holder.firstElementChild;
  document.body.appendChild(overlay);
  setTimeout(() => overlay.remove(), 1900);
}

function tryOpenChest(grade) {
  if (openingChest !== null) return;
  const st = chestStatus(state, LEVELS, grade);
  if (st.opened) { toast(`这个宝箱已经打开啦，得到过 💎 ${st.opened.diamonds} 颗钻石。`); return; }
  if (!st.unlocked) { toast(`🔒 宝箱还锁着，还差 ${st.remaining} 关通关就能打开啦！`); playSound('wrong'); return; }
  openingChest = grade;
  playSound('chest');
  render(); // 先播盖子弹开动画
  setTimeout(() => {
    const res = openChest(state, LEVELS, grade);
    openingChest = null;
    if (res.ok) {
      save();
      playSound('diamond');
      showChestCelebration(res.diamonds);
      toast(`🎉 宝箱打开啦！得到 💎 ${res.diamonds} 颗钻石！`);
    }
    render();
  }, 900);
}

const ENCOURAGE = [
  '仔细读题，慢慢想，你可以的！',
  '先读一读拼音，再选汉字。',
  '想一想这个字宝宝长什么样。',
  '不着急，算算陪你一起读。',
  '看清声调，读准字音哦。',
  '最后一题啦，加油冲刺！',
];

// ---------- 首页 ----------
function viewHome() {
  const cleared = LEVELS.filter((l) => (state.levels[l.id]?.stars || 0) > 0).length;
  const pending = state.mistakes.filter((m) => m.status === 'pending').length;
  return `${header()}
  <main class="page">
    <section class="hero card">
      <div class="bunny-hero" aria-hidden="true">${bunnySvg()}</div>
      <div>
        <h1>${py('你好，我是算算！')}</h1>
        <p>${py('和我一起去语文世界探险吧。')}</p>
        <div class="hero-stats">
          <span>★ ${titleOf(state.stars)}</span>
          <span>💰 ${state.coins} 金币</span>
          <span>💎 ${state.diamonds || 0} 钻石</span>
          <span>⭐ ${state.stars} 星星</span>
          <span>🔥 连对 ${state.streak}</span>
          <span>📅 打卡 ${state.checkin.streak} 天</span>
          <span>🧭 已通关 ${cleared}/${LEVELS.length} 关</span>
          <span>📖 已读绘本 ${Object.values(state.stories || {}).filter((x) => x && x.done).length}/${STORIES.length} 本</span>
        </div>
      </div>
    </section>
    <nav class="entries">
      <button class="entry entry-map" data-action="go" data-view="map">
        <span class="entry-icon">🧭</span><strong>${py('闯关地图')}</strong>
        <small>${py('上册拼音森林 · 下册汉字花园')}</small>
      </button>
      <button class="entry entry-story" data-action="go" data-view="stories">
        <span class="entry-icon">📚</span><strong>${py('绘本馆')}</strong>
        <small>${py('20个寓言小故事，读完有金币和星星')}</small>
      </button>
      <button class="entry entry-mistake" data-action="go" data-view="mistakes">
        <span class="entry-icon">📕</span><strong>${py('错题本')}</strong>
        <small>${pending ? `有 ${pending} 道错题等你订正` : '暂时没有待订正的错题'}</small>
      </button>
      <button class="entry entry-exam" data-action="go" data-view="examSetup">
        <span class="entry-icon">📝</span><strong>${py('模拟试卷')}</strong>
        <small>${py('按苏教版期末卷结构组卷，小测或正式卷')}</small>
      </button>
      <button class="entry entry-parent" data-action="go" data-view="parent">
        <span class="entry-icon">👪</span><strong>家长报告</strong>
        <small>知识点掌握度 · 错题统计 · 成绩趋势</small>
      </button>
    </nav>
    <section class="card">
      <h3>★ 我的徽章 <small>（${state.badges.length}/${BADGES.length}）</small></h3>
      <div class="badges">${BADGES.map((b) => `
        <div class="badge ${state.badges.includes(b.id) ? 'got' : 'locked'}" title="${esc(b.desc)}">
          <span>${b.icon}</span><small>${esc(b.name)}</small>
        </div>`).join('')}
      </div>
    </section>
    <section class="card settings">
      <label><input type="checkbox" data-action-change="toggle-pinyin" ${state.settings.pinyin ? 'checked' : ''}> 拼音标注</label>
      <label><input type="checkbox" data-action-change="toggle-countdown" ${state.settings.countdown ? 'checked' : ''}> 答题倒计时</label>
      <label><input type="checkbox" data-action-change="toggle-sound" ${state.settings.sound !== false ? 'checked' : ''}> 音效</label>
    </section>
  </main>`;
}

// ---------- 闯关地图（原型式：场景横幅 + 小白兔算算气泡 + 蜿蜒虚线路径 + 编号圆形节点） ----------
const MAP_THEMES = {
  1: { cls: 'forest', deco: '🌲🌳🍄🌲', animals: ['rabbit', 'squirrel', 'bird', 'snail'], sub: '跟着算算穿过拼音森林，读准拼音，认好汉字！' },
  2: { cls: 'town', deco: '🌸🌼🦋🌸', animals: ['butterfly', 'bee', 'chick', 'frog'], sub: '在汉字花园里读课文、背古诗，汉字宝宝开花啦。' },
};

function mapPathSvg(points, height) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]; const cur = points[i];
    const midY = (prev.y + cur.y) / 2;
    d += ` C ${prev.x} ${midY}, ${cur.x} ${midY}, ${cur.x} ${cur.y}`;
  }
  return `<svg class="map-path" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${d}" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="0.1 9" vector-effect="non-scaling-stroke" opacity="0.95"/>
    <path d="${d}" fill="none" stroke="rgba(46,125,50,0.35)" stroke-width="2.5" stroke-linecap="round"
      stroke-dasharray="7 8" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

function viewMap() {
  return `${header()}
  <main class="page map-page">
    ${GRADES.map((g) => {
      const levels = levelsOfGrade(g.grade);
      const theme = MAP_THEMES[g.grade];
      const currentIdx = levels.findIndex((l) => (state.levels[l.id]?.stars || 0) === 0);
      const clearedCount = levels.filter((l) => (state.levels[l.id]?.stars || 0) > 0).length;
      const bubble = currentIdx === -1
        ? `${g.world}全部通关啦，你太厉害了！`
        : clearedCount === 0
          ? `我们从第1关「${levels[0].name}」出发吧！`
          : `已经通关 ${clearedCount} 关，下一站是「${levels[currentIdx].name}」！`;
      const spacing = 122;
      const height = levels.length * spacing + 30;
      const points = levels.map((l, i) => ({
        x: i % 2 === 0 ? 27 : 73,
        y: 54 + i * spacing,
      }));
      return `<section class="map-world ${theme.cls}">
        <div class="map-banner">
          <div class="map-deco" aria-hidden="true">${theme.deco}</div>
          <h2>一年级${g.semester} · ${g.world}</h2>
          <p>${theme.sub}</p>
          <div class="bunny-bubble"><span class="bunny-face" aria-hidden="true">${bunnySvg()}</span>
            <span class="bubble-text">算算：${esc(bubble)}</span></div>
          <div class="map-animals" aria-hidden="true">${theme.animals.map((a) => animalSvg(a)).join('')}</div>
        </div>
        <div class="map-track" style="height:${height}px">
          ${mapPathSvg(points, height)}
          ${levels.map((l, i) => {
            const stars = state.levels[l.id]?.stars || 0;
            const done = stars > 0;
            const current = i === currentIdx;
            return `<button class="map-node ${done ? 'done' : ''} ${current ? 'current' : ''}"
              style="left:${points[i].x}%;top:${points[i].y - 34}px"
              data-action="start-level" data-id="${l.id}"
              aria-label="第${i + 1}关 ${esc(l.name)} ${esc(l.knowledge)}">
              <span class="node-circle">${done ? '✓' : i + 1}</span>
              <span class="node-name">${esc(l.name)}</span>
              <span class="node-knowledge">${esc(l.knowledge)}</span>
              <span class="node-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
            </button>`;
          }).join('')}
        </div>
        ${chestZone(g)}
      </section>`;
    }).join('')}
  </main>`;
}

// ---------- 闯关答题 ----------
function startLevel(levelId) {
  const level = levelById(levelId);
  session = {
    mode: 'level', level,
    questions: makeLevelQuestions(level, makeRng()),
    idx: 0, firstRight: 0, coinsEarned: 0,
  };
  setupQuestion();
  view = 'play';
  render();
}

function startRetry(mistake, similar) {
  const q = similar ? makeSimilar(mistake.question, makeRng()) : mistake.question;
  session = {
    mode: similar ? 'similar' : 'mistake',
    level: levelById(q.levelId), questions: [q], idx: 0,
    firstRight: 0, coinsEarned: 0, mistakeId: mistake.id,
  };
  setupQuestion();
  view = 'play';
  render();
}

function questionDuration(q) {
  return 45 + (q.type === 'fill' ? 10 : 0);
}

function setupQuestion() {
  const q = session.questions[session.idx];
  session.values = slotTypesOf(q).map(() => '');
  session.active = 0;
  session.selected = '';
  session.feedback = null;
  session.explainUsed = false;
  session.attempts = 0;
  session.hintUsed = false;
  session.showHint = false;
  session.timedOut = false;
  session.startedAt = Date.now();
  session.timeLeft = questionDuration(q);
  startTimer();
}

function stopTimer() {
  if (session?.timer) clearInterval(session.timer);
  if (examSession?.timer) clearInterval(examSession.timer);
}

function startTimer() {
  stopTimer();
  if (!state.settings.countdown || view === 'examPlay') return;
  session.timer = setInterval(() => {
    if (view !== 'play' || session.feedback || session.showHint) return;
    session.timeLeft -= 0.25;
    const bar = document.getElementById('timer-bar');
    const label = document.getElementById('timer-label');
    if (bar) {
      const total = questionDuration(session.questions[session.idx]);
      bar.style.width = `${Math.max(0, session.timeLeft / total * 100)}%`;
      bar.classList.toggle('low', session.timeLeft < 10);
    }
    if (label) { label.textContent = `⏰ ${Math.max(0, Math.ceil(session.timeLeft))}秒`; label.classList.toggle('low', session.timeLeft < 10); }
    if (session.timeLeft <= 0 && !session.timedOut) {
      session.timedOut = true;
      session.showHint = true;
      toast('⏰ 时间到啦，没关系，看看提示再慢慢想，不扣分。');
      render();
    }
  }, 250);
}

function viewPlay() {
  const q = session.questions[session.idx];
  const total = session.questions.length;
  const fb = session.feedback;
  const duration = questionDuration(q);
  const segments = session.questions.map((_, i) =>
    `<span class="segment ${i < session.idx || (i === session.idx && fb?.ok) ? 'done' : i === session.idx ? 'current' : ''}"></span>`).join('');
  const title = session.mode === 'level'
    ? `${session.level.icon} <span class="level-name">${py(session.level.name)}</span>`
    : session.mode === 'mistake' ? '📕 <span class="level-name">重练错题</span>' : '📕 <span class="level-name">练同类题</span>';
  // 提交只判定对错，默认不给正确答案/解析；点「看解析」才展开
  const explainHtml = fb?.showExplain
    ? `<p class="explain explain-box">正确答案：<strong>${py(q.answerText)}</strong><br>${py(q.explanation)}</p>`
    : '';
  const bubble = fb
    ? (fb.ok
      ? `<p><span class="check-landing ${fb.checkLanded ? 'landed' : ''}" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false"><path d="M28 53 L44 69 L74 34" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg></span>${py('答对啦，你真棒！')}</p><p class="explain">${py(fb.message)}</p>${explainHtml}`
      : `<p>🤔 ${py(fb.message)}</p>${explainHtml}`)
    : `<p>${py(ENCOURAGE[Math.min(session.idx, ENCOURAGE.length - 1)])}</p>`;
  const coins = session.mode === 'level' ? 10 : 5;
  return `
  <main class="page narrow play-page">
    <div class="play-top">
      <button class="chip-btn round" data-action="quit-play" aria-label="返回地图">←</button>
      ${title}
      <div class="segments" aria-label="答题进度">${segments}</div>
      <span class="chip-btn coins" title="金币">💰 ${state.coins}</span>
      <button class="chip-btn ${state.settings.pinyin ? 'on' : ''}" data-action="toggle-pinyin" title="拼音开关">拼</button>
      <button class="chip-btn ${state.settings.countdown ? 'on' : ''}" data-action="toggle-countdown" title="倒计时开关">⏰</button>
      <button class="chip-btn ${state.settings.sound !== false ? 'on' : ''}" data-action="toggle-sound" title="音效开关">${state.settings.sound !== false ? '🔊' : '🔇'}</button>
      <span class="play-count">第 ${session.idx + 1}/${total} 题</span>
    </div>
    ${bunnyBubble(bubble, fb ? (fb.ok ? 'happy' : 'shake') : '')}
    ${state.settings.countdown ? `<div class="timer-row">
      <div class="timer-track"><div id="timer-bar" class="${session.timeLeft < 10 ? 'low' : ''}" style="width:${Math.max(0, session.timeLeft / duration * 100)}%"></div></div>
      <span class="timer-label ${session.timeLeft < 10 ? 'low' : ''}" id="timer-label">⏰ ${Math.max(0, Math.ceil(session.timeLeft))}秒</span>
    </div>` : ''}
    ${questionCard(q, {
      coins,
      answer: answerArea(q, session.values, session.active, session.selected),
      hint: session.showHint ? `<div class="hint-box">💡 ${py(q.hint)}</div>` : '',
      actions: `<div class="actions center">
        ${fb?.ok
          ? `<button class="btn ghost" data-action="show-explain">${fb.showExplain ? '收起解析' : '👀 看解析'}</button>
             <button class="btn primary big" data-action="next-question">${session.idx + 1 >= total ? '看成绩 🏆' : '下一题 →'}</button>`
          : fb
            ? `<button class="btn primary big" data-action="retry-question">再试一次 ↻</button>
               <button class="btn ghost" data-action="show-explain">${fb.showExplain ? '收起解析' : '👀 看解析'}</button>`
            : `<button class="btn ghost" data-action="hint">💡 提示</button>
               <button class="btn primary big" data-action="submit-answer">提交答案 ✓</button>`}
      </div>`,
    })}
  </main>`;
}

function submitAnswer() {
  const q = session.questions[session.idx];
  const user = q.type === 'choice' ? session.selected : session.values;
  const res = validateAnswer(q, user);
  if (res.reason === 'incomplete') { toast('还有方框没填完哦。'); return; }
  if (q.type === 'choice' && !session.selected) { toast('先选一个答案吧。'); return; }
  session.attempts += 1;
  const first = session.attempts === 1;
  if (first) recordMastery(q, res.ok);

  if (!res.ok) {
    state.streak = 0;
    if (session.mode === 'level') addMistake(q, user);
    if (session.mode !== 'level') {
      const m = state.mistakes.find((x) => x.id === session.mistakeId);
      if (m && first) { m.count += 1; m.updatedAt = Date.now(); }
    }
    session.feedback = {
      ok: false,
      showExplain: false,
      message: '还不对哦，再读一读题目，想一想，你可以的！',
    };
    playSound('wrong');
    save(); render();
    return;
  }

  // 答对：发奖（温和惩罚只影响本题金币，不扣星不倒扣）
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  let coins = first ? 10 : 4;
  if (state.streak >= 3) coins += Math.min(state.streak, 8);
  if (session.hintUsed || session.explainUsed) coins = Math.ceil(coins / 2);
  if (session.timedOut) coins = Math.ceil(coins / 2);
  const elapsed = (Date.now() - session.startedAt) / 1000;
  if (first && !session.timedOut && elapsed < questionDuration(q) / 3) coins += 3;
  if (session.mode !== 'level') coins = 5;
  addCoins(coins);
  session.coinsEarned += coins;
  if (first) session.firstRight += 1;

  if (session.mode !== 'level') {
    const m = state.mistakes.find((x) => x.id === session.mistakeId);
    if (m && m.status === 'pending') {
      m.status = 'fixed';
      m.updatedAt = Date.now();
      state.fixedCount += 1;
    }
  }
  session.feedback = { ok: true, showExplain: false, message: `+${coins} 金币，连对 ${state.streak} 题！` };
  // 动画+音效在同一 handler 内同步触发，不等重渲染
  showCorrectOverlay();
  playSound('correct');
  playSound('coin');
  awardBadges();
  save(); render();
}

function nextQuestion() {
  if (session.idx + 1 < session.questions.length) {
    session.idx += 1;
    setupQuestion();
    render();
    return;
  }
  stopTimer();
  if (session.mode !== 'level') {
    toast('✅ 错题订正完成！');
    session = null;
    view = 'mistakes';
    render();
    return;
  }
  // 关卡结算
  const total = session.questions.length;
  const stars = session.firstRight >= total ? 3 : session.firstRight >= 4 ? 2 : 1;
  const prev = state.levels[session.level.id] || { stars: 0, plays: 0 };
  const firstClear = prev.stars === 0;
  let chest = 0;
  if (firstClear) { chest = 20; addCoins(chest); }
  state.levels[session.level.id] = { stars: Math.max(prev.stars, stars), plays: prev.plays + 1 };
  state.stars = Object.values(state.levels).reduce((s, l) => s + l.stars, 0);
  session.result = { stars, firstClear, chest };
  playSound('levelup');
  if (chest) playSound('coin');
  awardBadges();
  save();
  view = 'levelResult';
  render();
}

function viewLevelResult() {
  const r = session.result;
  return `${header()}
  <main class="page narrow">
    <section class="card result">
      <div class="result-bunny">${bunnySvg()}<span class="result-emoji">🎉</span></div>
      <h1>${py('通关啦！')}</h1>
      <div class="big-stars">${'⭐'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
      <p>一次答对 ${session.firstRight}/${session.questions.length} 题</p>
      <p>💰 本关获得 ${session.coinsEarned + r.chest} 金币${r.firstClear ? `（含首通宝箱 🎁 +${r.chest}）` : ''}</p>
      <div class="actions center">
        <button class="btn ghost" data-action="start-level" data-id="${session.level.id}">再玩一次</button>
        <button class="btn primary big" data-action="go" data-view="map">回地图 🧭</button>
      </div>
    </section>
  </main>`;
}

// ---------- 错题本 ----------
function viewMistakes() {
  const f = mistakeFilter;
  const list = state.mistakes.filter((m) =>
    (f.grade === 'all' || m.question.grade === Number(f.grade)) &&
    (f.status === 'all' || m.status === f.status) &&
    (f.type === 'all' || m.question.type === f.type));
  const groups = {};
  list.forEach((m) => { (groups[m.question.knowledge] ||= []).push(m); });
  const pending = state.mistakes.filter((m) => m.status === 'pending').length;
  const fixed = state.mistakes.filter((m) => m.status === 'fixed').length;
  return `${header()}
  <main class="page">
    <h1 class="page-title">📕 ${py('错题本')}</h1>
    <p class="sub">待订正 ${pending} 道 · 已订正 ${fixed} 道。重练答对就能订正，还能得金币。</p>
    <div class="filters">
      <select data-action-change="filter-grade">
        <option value="all" ${f.grade === 'all' ? 'selected' : ''}>全部学期</option>
        ${GRADES.map((g) => `<option value="${g.grade}" ${String(f.grade) === String(g.grade) ? 'selected' : ''}>${g.semester}</option>`).join('')}
      </select>
      <select data-action-change="filter-status">
        <option value="pending" ${f.status === 'pending' ? 'selected' : ''}>待订正</option>
        <option value="fixed" ${f.status === 'fixed' ? 'selected' : ''}>已订正</option>
        <option value="all" ${f.status === 'all' ? 'selected' : ''}>全部状态</option>
      </select>
      <select data-action-change="filter-type">
        <option value="all" ${f.type === 'all' ? 'selected' : ''}>全部题型</option>
        <option value="choice" ${f.type === 'choice' ? 'selected' : ''}>选择题</option>
        <option value="fill" ${f.type === 'fill' ? 'selected' : ''}>选字填空</option>
      </select>
    </div>
    ${list.length === 0 ? `<section class="card empty"><span class="empty-bunny">${bunnySvg()}</span>${py('这里还没有错题，继续保持！')}</section>` :
      Object.entries(groups).map(([knowledge, items]) => `
        <section class="grade-block">
          <h2>${esc(knowledge)} <small>（${items.length}道）</small></h2>
          ${items.map((m) => `
            <article class="card mistake">
              <div class="q-meta">
                <span class="tag">${m.question.grade === 2 ? '下册' : '上册'}</span>
                <span class="tag ${m.status === 'fixed' ? 'green' : 'red'}">${m.status === 'fixed' ? '✅ 已订正' : '… 待订正'}</span>
                <span class="tag light">错了 ${m.count} 次</span>
                <span class="tag light">${new Date(m.updatedAt).toLocaleDateString()}</span>
              </div>
              <p class="mistake-stem">${py(m.question.stem)}</p>
              ${renderVisual(m.question.visual)}
              <p>你的答案：<strong class="wrong-text">${esc(m.userAnswer)}</strong>
                　正确答案：<strong class="right-text">${py(m.question.answerText)}</strong></p>
              <details><summary>看讲解</summary><p>${py(m.question.explanation)}</p></details>
              <div class="actions">
                <button class="btn ghost" data-action="retry-mistake" data-id="${m.id}">重练这道题</button>
                <button class="btn primary" data-action="similar-mistake" data-id="${m.id}">练同类题</button>
              </div>
            </article>`).join('')}
        </section>`).join('')}
  </main>`;
}

// ---------- 模拟试卷 ----------
function viewExamSetup() {
  const s = examSetup;
  return `${header()}
  <main class="page narrow">
    <h1 class="page-title">📝 ${py('模拟试卷')}</h1>
    <p class="sub">按苏教版一年级语文期末卷结构组卷：满分100分＋附加题10分，题目原创。</p>
    <section class="card">
      <h3>选择学期</h3>
      <div class="choice-row">${GRADES.map((g) =>
        `<button class="pill ${s.grade === g.grade ? 'on' : ''}" data-action="exam-grade" data-g="${g.grade}">${g.semester} · ${g.world}</button>`).join('')}
      </div>
      <h3>考试范围</h3>
      <div class="choice-row">
        <button class="pill ${s.scope === 'all' ? 'on' : ''}" data-action="exam-scope" data-id="all">全册综合</button>
        ${levelsOfGrade(s.grade).map((l) =>
          `<button class="pill ${s.scope === l.id ? 'on' : ''}" data-action="exam-scope" data-id="${l.id}">${esc(l.knowledge)}</button>`).join('')}
      </div>
      <h3>试卷类型</h3>
      <div class="choice-row">
        <button class="pill ${s.mode === 'quiz' ? 'on' : ''}" data-action="exam-mode" data-mode="quiz">小测 · 10题 · 10分钟</button>
        <button class="pill ${s.mode === 'formal' ? 'on' : ''}" data-action="exam-mode" data-mode="formal">正式卷 · 20题 · 25分钟</button>
      </div>
      <div class="actions center">
        <button class="btn primary big" data-action="start-exam">开始考试 🚀</button>
      </div>
      <p class="note">大题结构：拼音、识字、词语、句子、阅读，另有附加题10分。</p>
    </section>
    ${state.exams.length ? `<section class="card"><h3>最近成绩</h3>
      ${state.exams.slice(0, 5).map((e) =>
        `<p>${esc(e.title)}：<strong>${e.score}分</strong>＋附加${e.bonusScore}分（${new Date(e.date).toLocaleDateString()}）</p>`).join('')}
    </section>` : ''}
  </main>`;
}

function startExam() {
  const exam = makeExam({ ...examSetup, rng: makeRng() });
  examSession = {
    exam, current: 0, answers: {}, marked: new Set(),
    timeLeft: exam.durationSec, startedAt: Date.now(), confirmSubmit: false,
  };
  view = 'examPlay';
  render();
  stopTimer();
  examSession.timer = setInterval(() => {
    if (view !== 'examPlay') return;
    examSession.timeLeft -= 1;
    const label = document.getElementById('exam-timer');
    if (label) label.textContent = `⏰ ${fmtTime(Math.max(0, examSession.timeLeft))}`;
    if (examSession.timeLeft <= 0) {
      toast('⏰ 考试时间到，自动交卷。');
      submitExam();
    }
  }, 1000);
}
const fmtTime = (s) => { const t = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function examQuestions() {
  return [...examSession.exam.questions, examSession.exam.bonus];
}
function currentAnswer(q, idx) {
  if (!examSession.answers[idx]) {
    examSession.answers[idx] = q.type === 'choice'
      ? { selected: '' }
      : { values: slotTypesOf(q).map(() => ''), active: 0 };
  }
  return examSession.answers[idx];
}
function isAnswered(q, idx) {
  const a = examSession.answers[idx];
  if (!a) return false;
  return q.type === 'choice' ? !!a.selected : a.values.some((v) => v);
}

function viewExamPlay() {
  const qs = examQuestions();
  const idx = examSession.current;
  const q = qs[idx];
  const ans = currentAnswer(q, idx);
  // 题号按大题分组
  let nav = '';
  let lastSection = '';
  qs.forEach((qq, i) => {
    if (qq.section !== lastSection) {
      nav += `<div class="nav-section">${esc(qq.section)}</div>`;
      lastSection = qq.section;
    }
    nav += `<button class="nav-num ${i === idx ? 'current' : ''} ${isAnswered(qq, i) ? 'done' : ''} ${examSession.marked.has(i) ? 'marked' : ''}"
      data-action="exam-goto" data-idx="${i}">${i + 1}</button>`;
  });
  return `${header()}
  <main class="page exam-page">
    <div class="exam-head">
      <span class="exam-title">📝 ${esc(examSession.exam.title)}</span>
      <span class="chip-btn coins" title="金币">💰 ${state.coins}</span>
      <button class="chip-btn ${state.settings.pinyin ? 'on' : ''}" data-action="toggle-pinyin" title="拼音开关">拼</button>
      <span class="timer-label" id="exam-timer">⏰ ${fmtTime(Math.max(0, examSession.timeLeft))}</span>
      <span class="play-count">已答 ${qs.filter((qq, i) => isAnswered(qq, i)).length}/${qs.length}</span>
    </div>
    <div class="exam-layout">
      <aside class="card exam-nav">${nav}
        <p class="note">●已答 · 🚩标记回看</p>
      </aside>
      <div class="exam-main">
        <p class="exam-section-line">${esc(q.section)}（${q.score}分）· 第 ${idx + 1} 题</p>
        ${questionCard(q, { answer: answerArea(q, ans.values || [], ans.active || 0, ans.selected || '') })}
        <div class="actions">
          <button class="btn ghost" data-action="exam-prev" ${idx === 0 ? 'disabled' : ''}>← 上一题</button>
          <button class="btn ghost" data-action="exam-mark">${examSession.marked.has(idx) ? '取消标记' : '🚩 标记'}</button>
          ${idx + 1 < qs.length
            ? '<button class="btn primary" data-action="exam-next">下一题 →</button>'
            : '<button class="btn primary" data-action="exam-submit">交卷 ✓</button>'}
        </div>
        ${examSession.confirmSubmit ? `<div class="card confirm">
          <p>还有 ${qs.filter((qq, i) => !isAnswered(qq, i)).length} 题没答，确定交卷吗？</p>
          <div class="actions center">
            <button class="btn ghost" data-action="exam-cancel-submit">再检查一下</button>
            <button class="btn primary" data-action="exam-confirm-submit">确定交卷</button>
          </div></div>` : ''}
      </div>
    </div>
  </main>`;
}

function submitExam() {
  stopTimer();
  const { exam } = examSession;
  const qs = examQuestions();
  let score = 0; let bonusScore = 0; let correct = 0;
  const details = qs.map((q, i) => {
    const a = examSession.answers[i];
    const user = q.type === 'choice' ? (a?.selected || '') : (a?.values || []);
    const ok = validateAnswer(q, user).ok;
    recordMastery(q, ok);
    if (ok) {
      correct += 1;
      if (q.section === '附加题') bonusScore += q.score; else score += q.score;
    } else {
      addMistake(q, user);
    }
    return { q, user, ok };
  });
  score = Math.round(score * 10) / 10;
  const useSec = Math.round((Date.now() - examSession.startedAt) / 1000);
  const record = {
    id: exam.id, title: exam.title, grade: exam.grade, mode: exam.mode,
    score, bonusScore, correct, total: qs.length, useSec, date: Date.now(),
  };
  state.exams.unshift(record);
  const coins = Math.round(score / 10) + (bonusScore > 0 ? 5 : 0);
  addCoins(coins);
  examResult = { record, details, coins };
  examSession = null;
  playSound(score >= 60 ? 'levelup' : 'wrong');
  awardBadges();
  save();
  view = 'examResult';
  render();
}

function viewExamResult() {
  const { record, details, coins } = examResult;
  const sections = {};
  details.forEach((d) => {
    const s = sections[d.q.section] ||= { got: 0, full: 0 };
    s.full += d.q.score;
    if (d.ok) s.got += d.q.score;
  });
  const knowledge = {};
  details.forEach((d) => {
    const k = knowledge[d.q.knowledge] ||= { right: 0, total: 0 };
    k.total += 1;
    if (d.ok) k.right += 1;
  });
  return `${header()}
  <main class="page narrow">
    <section class="card result">
      ${record.score >= 60 ? `<div class="result-check" aria-hidden="true">
        <svg class="check-svg" viewBox="0 0 100 100" focusable="false">
          <path class="check-path" d="M28 53 L44 69 L74 34" fill="none" stroke="#fff"
            stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>` : ''}
      <div class="result-bunny">${bunnySvg()}<span class="result-emoji">${record.score >= 90 ? '🏆' : record.score >= 60 ? '🎉' : '💪'}</span></div>
      <h1>${esc(record.title)}成绩单</h1>
      <div class="score-big">${record.score}<small>分</small></div>
      <p>附加题 +${record.bonusScore} 分 · 答对 ${record.correct}/${record.total} 题 ·
         用时 ${fmtTime(record.useSec)} · 💰 +${coins} 金币</p>
      <p class="sub">错题已经自动放进错题本啦。</p>
    </section>
    <section class="card">
      <h3>各大题得分</h3>
      ${Object.entries(sections).map(([name, s]) => `
        <div class="bar-row"><span>${esc(name)}</span>
          <div class="bar"><div style="width:${s.full ? s.got / s.full * 100 : 0}%"></div></div>
          <strong>${Math.round(s.got * 10) / 10}/${s.full}</strong></div>`).join('')}
      <h3>知识点表现</h3>
      ${Object.entries(knowledge).map(([name, k]) => `
        <div class="bar-row"><span>${esc(name)}</span>
          <div class="bar"><div style="width:${k.right / k.total * 100}%"></div></div>
          <strong>${k.right}/${k.total}</strong></div>`).join('')}
    </section>
    <section class="card">
      <h3>逐题讲解</h3>
      ${details.map((d, i) => `
        <details class="review ${d.ok ? 'ok' : 'bad'}">
          <summary>${d.ok ? '✅' : '❌'} 第${i + 1}题（${esc(d.q.section)}）${py(d.q.stem)}</summary>
          ${renderVisual(d.q.visual)}
          <p>你的答案：<strong>${esc(userAnswerText(d.q, d.user))}</strong>　
             正确答案：<strong>${py(d.q.answerText)}</strong></p>
          <p>${py(d.q.explanation)}</p>
        </details>`).join('')}
    </section>
    <div class="actions center">
      <button class="btn ghost" data-action="go" data-view="mistakes">去错题本订正 📕</button>
      <button class="btn primary big" data-action="go" data-view="examSetup">再来一套 📝</button>
    </div>
  </main>`;
}

// ---------- 家长报告 ----------
function viewParent() {
  const mastery = Object.entries(state.mastery)
    .map(([name, m]) => ({ name, ...m, rate: m.total ? m.right / m.total : 0 }))
    .sort((a, b) => a.rate - b.rate);
  const pending = state.mistakes.filter((m) => m.status === 'pending');
  const byKnowledge = {};
  pending.forEach((m) => { byKnowledge[m.question.knowledge] = (byKnowledge[m.question.knowledge] || 0) + 1; });
  const exams = state.exams.slice(0, 10).reverse();
  const avg = state.exams.length
    ? Math.round(state.exams.reduce((s, e) => s + e.score, 0) / state.exams.length) : 0;
  return `${header()}
  <main class="page">
    <h1 class="page-title">👪 家长报告</h1>
    <section class="card">
      <h3>学习概览</h3>
      <div class="hero-stats">
        <span>★ ${titleOf(state.stars)}</span><span>⭐ ${state.stars} 星</span>
        <span>💰 ${state.coins} 金币</span><span>💎 ${state.diamonds || 0} 钻石</span><span>🔥 最高连对 ${state.bestStreak}</span>
        <span>📅 连续打卡 ${state.checkin.streak} 天</span>
        <span>📕 待订正错题 ${pending.length} 道</span>
        <span>📝 试卷 ${state.exams.length} 套 · 平均 ${avg} 分</span>
      </div>
    </section>
    <section class="card">
      <h3>💎 地图宝箱（钻石共 ${state.diamonds || 0} 颗）</h3>
      ${GRADES.map((g) => {
        const st = chestStatus(state, LEVELS, g.grade);
        return `<div class="bar-row"><span>${g.semester} · ${g.world}</span>
          <div class="bar"><div style="width:${st.total ? st.cleared / st.total * 100 : 0}%"></div></div>
          <strong>${st.opened ? `✅ 已打开 +💎${st.opened.diamonds}` : st.unlocked ? '🎁 可打开' : `🔒 还差${st.remaining}关`}</strong></div>`;
      }).join('')}
    </section>
    <section class="card">
      <h3>📚 绘本阅读进度（${Object.values(state.stories || {}).filter((x) => x && x.done).length}/${STORIES.length} 本）</h3>
      <div class="story-progress">${STORIES.map((st) => {
        const rec = (state.stories || {})[st.id];
        return `<span class="story-chip ${rec?.done ? 'done' : ''}">${st.emoji} ${esc(st.title)}${rec?.done ? ` ${'★'.repeat(rec.stars || 1)}` : ''}</span>`;
      }).join('')}</div>
    </section>
    <section class="card">
      <h3>🎙️ 真人发音</h3><p class="sub">拼音发音来自 Audio-CMN 真人录音（CC BY-SA 4.0），录制：Chen Wang，项目：Hugo Pierre Lopez。仓库：https://github.com/hugolpz/audio-cmn</p></section><section class="card"><h3>知识点掌握度（一次答对率，弱的在前面）</h3>
      ${mastery.length === 0 ? '<p class="sub">还没有答题记录，先去闯一关吧。</p>' :
        mastery.map((m) => `
          <div class="bar-row"><span>${esc(m.name)}</span>
            <div class="bar"><div style="width:${m.rate * 100}%" class="${m.rate < 0.6 ? 'weak' : ''}"></div></div>
            <strong>${Math.round(m.rate * 100)}%（${m.right}/${m.total}）</strong></div>`).join('')}
    </section>
    <section class="card">
      <h3>错题分布（待订正）</h3>
      ${pending.length === 0 ? '<p class="sub">没有待订正错题 🎉</p>' :
        Object.entries(byKnowledge).sort((a, b) => b[1] - a[1]).map(([name, n]) =>
          `<div class="bar-row"><span>${esc(name)}</span>
            <div class="bar"><div class="weak" style="width:${n / pending.length * 100}%"></div></div>
            <strong>${n}道</strong></div>`).join('')}
    </section>
    <section class="card">
      <h3>模拟试卷成绩趋势</h3>
      ${exams.length === 0 ? '<p class="sub">还没有试卷记录。</p>' : `
        <div class="trend">${exams.map((e) => `
          <div class="trend-col">
            <div class="trend-bar" style="height:${Math.max(6, e.score)}%" title="${esc(e.title)} ${e.score}分"></div>
            <small>${e.score}</small>
          </div>`).join('')}</div>
        ${state.exams.slice(0, 5).map((e) =>
          `<p>${new Date(e.date).toLocaleDateString()} ${esc(e.title)}：<strong>${e.score}分</strong>＋附加${e.bonusScore}，答对${e.correct}/${e.total}，用时${fmtTime(e.useSec)}</p>`).join('')}`}
    </section>
    <section class="card settings">
      <h3>设置</h3>
      <label><input type="checkbox" data-action-change="toggle-pinyin" ${state.settings.pinyin ? 'checked' : ''}> 拼音标注</label>
      <label><input type="checkbox" data-action-change="toggle-countdown" ${state.settings.countdown ? 'checked' : ''}> 答题倒计时</label>
      <label><input type="checkbox" data-action-change="toggle-sound" ${state.settings.sound !== false ? 'checked' : ''}> 音效</label>
      <button class="btn danger" data-action="reset-data">重置全部学习数据</button>
      <p class="note">题目依据苏教版一年级语文上、下册知识点原创编写，古诗为公版作品；
        绘本为常见寓言的儿童化重讲。数据保存在本机浏览器。</p>
    </section>
  </main>`;
}

// ---------- 绘本馆（20个寓言小故事） ----------
function viewStories() {
  const doneCount = STORIES.filter((st) => state.stories?.[st.id]?.done).length;
  return `${header()}
  <main class="page">
    <h1 class="page-title">📚 ${py('绘本馆')}</h1>
    <p class="sub">${py('读一读寓言小故事，回答小问题，得金币和星星。')}已读完 ${doneCount}/${STORIES.length} 本。</p>
    <div class="bookshelf">
      ${STORIES.map((st) => {
        const rec = state.stories?.[st.id];
        return `<button class="book-card" data-action="open-story" data-id="${st.id}"
          style="--book-color:${esc(st.color || '#58b368')}" aria-label="读绘本《${esc(st.title)}》">
          <span class="book-cover"><span class="book-emoji">${animalIdOfEmoji(st.emoji) ? animalSvg(animalIdOfEmoji(st.emoji)) : st.emoji}</span>
            <span class="book-title">${py(st.title)}</span>
            <span class="book-stars">${rec?.done ? `${'★'.repeat(rec.stars || 1)}${'☆'.repeat(3 - (rec.stars || 1))} 已读完` : '☆☆☆ 还没读'}</span>
          </span>
        </button>`;
      }).join('')}
    </div>
  </main>`;
}

function openStory(id) {
  const story = storyById(id);
  if (!story) return;
  storySession = { story, page: 0, phase: 'read', qIdx: 0, selected: '', feedback: null, correct: 0, rewarded: false };
  view = 'storyRead';
  render();
}

function viewStoryRead() {
  const { story } = storySession;
  if (storySession.phase === 'quiz') return viewStoryQuiz();
  if (storySession.phase === 'done') return viewStoryDone();
  const page = story.pages[storySession.page];
  const last = storySession.page >= story.pages.length - 1;
  return `${header()}
  <main class="page narrow story-page">
    <div class="play-top">
      <button class="chip-btn round" data-action="go" data-view="stories" aria-label="返回绘本馆">←</button>
      <span class="level-name">${story.emoji} ${py(story.title)}</span>
      <span class="play-count">第 ${storySession.page + 1}/${story.pages.length} 页</span>
    </div>
    <section class="card story-book" style="--book-color:${esc(story.color || '#58b368')}">
      <div class="story-scene">${renderVisual({ kind: 'scene', text: page.scene, color: story.color })}</div>
      <p class="story-text">${py(page.text)}</p>
      <div class="story-dots">${story.pages.map((_, i) =>
        `<span class="dot ${i === storySession.page ? 'on' : i < storySession.page ? 'done' : ''}"></span>`).join('')}</div>
      <div class="actions center">
        <button class="btn ghost" data-action="story-prev" ${storySession.page === 0 ? 'disabled' : ''}>← 上一页</button>
        ${last
          ? '<button class="btn primary big" data-action="story-start-quiz">读完啦，答小问题 ✏️</button>'
          : '<button class="btn primary big" data-action="story-next">下一页 →</button>'}
      </div>
    </section>
  </main>`;
}

function viewStoryQuiz() {
  const { story } = storySession;
  const q = story.questions[storySession.qIdx];
  const fb = storySession.feedback;
  const bubble = fb
    ? (fb.ok
      ? `<p><span class="check-landing ${fb.checkLanded ? 'landed' : ''}" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false"><path d="M28 53 L44 69 L74 34" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg></span>${py('答对啦，你真棒！')}</p>`
      : `<p>🤔 ${py('再想一想故事里发生了什么。')}</p>`)
    : `<p>${py('想一想刚才的故事，选一选。')}</p>`;
  return `${header()}
  <main class="page narrow play-page">
    <div class="play-top">
      <button class="chip-btn round" data-action="go" data-view="stories" aria-label="返回绘本馆">←</button>
      <span class="level-name">${story.emoji} ${py(story.title)}</span>
      <span class="play-count">小问题 ${storySession.qIdx + 1}/${story.questions.length}</span>
    </div>
    ${bunnyBubble(bubble, fb ? (fb.ok ? 'happy' : 'shake') : '')}
    <section class="card question-card">
      <div class="q-meta"><span class="tag">${py('故事理解')}</span></div>
      <p class="q-prompt">${py(q.stem)}</p>
      <div class="answer-area"><div class="options">${q.options.map((o) =>
        `<button type="button" class="option ${String(o).length > 6 ? 'long' : ''} ${storySession.selected === o ? 'selected' : ''}"
          data-action="story-choice" data-value="${esc(o)}">${py(o)}</button>`).join('')}</div></div>
      ${fb?.showExplain ? `<p class="explain explain-box">正确答案：<strong>${py(q.answer)}</strong><br>${py(q.explanation)}</p>` : ''}
      <div class="actions center">
        ${fb?.ok
          ? `<button class="btn ghost" data-action="story-explain">${fb.showExplain ? '收起解析' : '👀 看解析'}</button>
             <button class="btn primary big" data-action="story-next-q">${storySession.qIdx + 1 >= story.questions.length ? '看寓意 🌟' : '下一题 →'}</button>`
          : fb
            ? `<button class="btn primary big" data-action="story-retry">再试一次 ↻</button>
               <button class="btn ghost" data-action="story-explain">${fb.showExplain ? '收起解析' : '👀 看解析'}</button>`
            : '<button class="btn primary big" data-action="story-submit">提交答案 ✓</button>'}
      </div>
    </section>
  </main>`;
}

function viewStoryDone() {
  const { story } = storySession;
  const rec = state.stories?.[story.id] || {};
  return `${header()}
  <main class="page narrow">
    <section class="card result">
      <div class="result-bunny">${bunnySvg()}<span class="result-emoji">${story.emoji}</span></div>
      <h1>${py('读完啦！')}《${py(story.title)}》</h1>
      <div class="big-stars">${'⭐'.repeat(rec.stars || 1)}${'☆'.repeat(3 - (rec.stars || 1))}</div>
      <p class="story-moral">🌟 ${py('小寓意：')}${py(story.moral)}</p>
      <p>💰 +${storySession.coinsEarned || 0} 金币</p>
      <div class="actions center">
        <button class="btn ghost" data-action="open-story" data-id="${story.id}">再读一次</button>
        <button class="btn primary big" data-action="go" data-view="stories">回绘本馆 📚</button>
      </div>
    </section>
  </main>`;
}

function storySubmit() {
  const q = storySession.story.questions[storySession.qIdx];
  if (!storySession.selected) { toast('先选一个答案吧。'); return; }
  const ok = storySession.selected === q.answer;
  if (ok) {
    if (!storySession.feedback?.ok) storySession.correct += 1;
    storySession.feedback = { ok: true, showExplain: false };
    // 大√飞入气泡需要 session.feedback 兼容 landCheckBadge
    session = session || {};
    session.feedback = storySession.feedback;
    showCorrectOverlay();
    playSound('correct'); playSound('coin');
  } else {
    storySession.feedback = { ok: false, showExplain: false };
    playSound('wrong');
  }
  render();
}

function storyNextQ() {
  if (storySession.qIdx + 1 < storySession.story.questions.length) {
    storySession.qIdx += 1;
    storySession.selected = '';
    storySession.feedback = null;
    render();
    return;
  }
  // 读完奖励：星星按答对数，金币首次读完20、重读5
  const story = storySession.story;
  const stars = storySession.correct >= story.questions.length ? 3 : storySession.correct >= 1 ? 2 : 1;
  const prev = state.stories?.[story.id];
  const coins = prev?.done ? 5 : 20;
  state.stories = state.stories || {};
  state.stories[story.id] = {
    done: true, stars: Math.max(prev?.stars || 0, stars), readAt: Date.now(),
  };
  storySession.coinsEarned = coins;
  addCoins(coins);
  storySession.phase = 'done';
  playSound('levelup');
  awardBadges();
  save();
  render();
}

// ---------- 渲染与事件 ----------
function render() {
  const views = {
    home: viewHome, map: viewMap, play: viewPlay, levelResult: viewLevelResult,
    mistakes: viewMistakes, examSetup: viewExamSetup, examPlay: viewExamPlay,
    stories: viewStories, storyRead: viewStoryRead,
    examResult: viewExamResult, parent: viewParent,
  };
  app.innerHTML = (views[view] || viewHome)() + `<footer class="app-version">语文大冒险 ${APP_VERSION}</footer>`;
  window.scrollTo(0, 0);
}

// 当前答题上下文（闯关或试卷）
function answerContext() {
  if (view === 'play') return { q: session.questions[session.idx], holder: session };
  if (view === 'examPlay') {
    const q = examQuestions()[examSession.current];
    return { q, holder: currentAnswer(q, examSession.current) };
  }
  return null;
}

function pressKey(key) {
  const ctx = answerContext();
  if (!ctx) return;
  const { q, holder } = ctx;
  const types = slotTypesOf(q);
  if (!types.length) return;
  const idx = Math.min(holder.active || 0, types.length - 1);
  holder.values[idx] = key;
  if (idx + 1 < types.length) holder.active = idx + 1;
  render();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  ensureAudio(); // 首次手势解锁 AudioContext
  if (['key', 'choice', 'slot'].includes(action)) playSound('click');
  switch (action) {
    case 'go': stopTimer(); view = el.dataset.view; render(); break;
    case 'toggle-pinyin':
      state.settings.pinyin = !state.settings.pinyin; save(); render(); break;
    case 'toggle-countdown':
      state.settings.countdown = !state.settings.countdown; save();
      if (view === 'play' && state.settings.countdown) startTimer(); else stopTimer();
      render(); break;
    case 'toggle-sound':
      state.settings.sound = state.settings.sound === false ? true : false; save(); render();
      if (state.settings.sound) playSound('click');
      break;
    case 'start-level': startLevel(el.dataset.id); break;
    case 'open-chest': tryOpenChest(Number(el.dataset.grade)); break;
    case 'quit-play': stopTimer(); session = null; view = 'map'; render(); break;
    case 'choice': {
      if (view === 'play' && session.feedback) break;
      const ctx = answerContext();
      if (ctx) { ctx.holder.selected = el.dataset.value; render(); }
      break;
    }
    case 'slot': {
      if (view === 'play' && session.feedback) break;
      const ctx = answerContext();
      if (ctx) { ctx.holder.active = Number(el.dataset.idx); render(); }
      break;
    }
    case 'key': if (!(view === 'play' && session.feedback)) pressKey(el.dataset.key); break;
    case 'hint':
      session.hintUsed = true;
      session.showHint = !session.showHint;
      render();
      break;
    case 'submit-answer': submitAnswer(); break;
    case 'speak': speakText(el.dataset.text); break;
    case 'show-explain':
      if (session?.feedback) {
        session.feedback.showExplain = !session.feedback.showExplain;
        // 答错时看解析：本题金币按用过提示计，避免直接抄答案
        if (session.feedback.showExplain && !session.feedback.ok) session.explainUsed = true;
        render();
      }
      break;
    case 'retry-question':
      // 保留已填内容让孩子修改，判定结果清除，回到提交状态
      if (session) { session.feedback = null; session.showHint = false; render(); }
      break;
    case 'next-question': nextQuestion(); break;
    case 'retry-mistake':
    case 'similar-mistake': {
      const m = state.mistakes.find((x) => x.id === el.dataset.id);
      if (m) startRetry(m, action === 'similar-mistake');
      break;
    }
    case 'exam-grade':
      examSetup.grade = Number(el.dataset.g);
      examSetup.scope = 'all';
      render();
      break;
    case 'exam-scope': examSetup.scope = el.dataset.id; render(); break;
    case 'exam-mode': examSetup.mode = el.dataset.mode; render(); break;
    case 'start-exam': startExam(); break;
    case 'exam-goto': examSession.current = Number(el.dataset.idx); examSession.confirmSubmit = false; render(); break;
    case 'exam-prev': examSession.current = Math.max(0, examSession.current - 1); render(); break;
    case 'exam-next':
      examSession.current = Math.min(examQuestions().length - 1, examSession.current + 1);
      render();
      break;
    case 'exam-mark': {
      const i = examSession.current;
      examSession.marked.has(i) ? examSession.marked.delete(i) : examSession.marked.add(i);
      render();
      break;
    }
    case 'exam-submit': examSession.confirmSubmit = true; render(); break;
    case 'exam-cancel-submit': examSession.confirmSubmit = false; render(); break;
    case 'exam-confirm-submit': submitExam(); break;
    case 'reset-data':
      if (confirm('确定要清空全部学习数据吗？进度、金币、错题和成绩都会删除。')) {
        state = resetState();
        doCheckin(state);
        save();
        view = 'home';
        render();
        toast('数据已重置。');
      }
      break;
    case 'open-story': openStory(el.dataset.id); break;
    case 'story-prev': storySession.page = Math.max(0, storySession.page - 1); playSound('click'); render(); break;
    case 'story-next': storySession.page = Math.min(storySession.story.pages.length - 1, storySession.page + 1); playSound('click'); render(); break;
    case 'story-start-quiz': storySession.phase = 'quiz'; storySession.qIdx = 0; storySession.selected = ''; storySession.feedback = null; storySession.correct = 0; render(); break;
    case 'story-choice': if (!storySession.feedback) { storySession.selected = el.dataset.value; playSound('click'); render(); } break;
    case 'story-submit': storySubmit(); break;
    case 'story-retry': storySession.feedback = null; render(); break;
    case 'story-explain': if (storySession?.feedback) { storySession.feedback.showExplain = !storySession.feedback.showExplain; render(); } break;
    case 'story-next-q': storyNextQ(); break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-action-change]');
  if (!el) return;
  switch (el.dataset.actionChange) {
    case 'toggle-pinyin': state.settings.pinyin = el.checked; save(); render(); break;
    case 'toggle-countdown': state.settings.countdown = el.checked; save(); render(); break;
    case 'toggle-sound': state.settings.sound = el.checked; save(); render(); break;
    case 'filter-grade': mistakeFilter.grade = el.value; render(); break;
    case 'filter-status': mistakeFilter.status = el.value; render(); break;
    case 'filter-type': mistakeFilter.type = el.value; render(); break;
    default: break;
  }
});

// 启动：每日打卡 + 首次渲染 + 注册 Service Worker
if (doCheckin(state)) {
  addCoins(5);
  setTimeout(() => toast(`📅 打卡成功！连续 ${state.checkin.streak} 天，+5 金币`), 400);
}
awardBadges();
save();
render();

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 新版 SW 接管后自动刷新一次拿新代码；sessionStorage 标记防死循环，首次安装不刷新
    if (!hadController || sessionStorage.getItem('chinese-sw-reloaded')) return;
    sessionStorage.setItem('chinese-sw-reloaded', '1');
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => { /* 离线缓存可选 */ });
  });
}
