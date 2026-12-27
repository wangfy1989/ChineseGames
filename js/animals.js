// 原创手绘风小动物 SVG（参考苏教版一年级语文课本插图常见小动物形象与场景，
// 圆润造型、水彩感柔和配色；全部为原创绘制，不复制/描摹课本插图原图）
// 每只动物画在 120x120 坐标系内，animalSvg 返回完整 <svg>，animalGroup 返回 <g> 供场景拼装。

const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3a2e39"/><circle cx="${x + 1.4}" cy="${y - 1.4}" r="${r * 0.35}" fill="#fff"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4.4" fill="#ffc2d1" opacity="0.9"/>`;

const DRAW = {
  rabbit: () => `
    <ellipse cx="42" cy="30" rx="11" ry="28" transform="rotate(-9 42 30)" fill="#fff" stroke="#ecd3dc" stroke-width="2.5"/>
    <ellipse cx="42" cy="33" rx="5.4" ry="18" transform="rotate(-9 42 33)" fill="#ffb7c9"/>
    <ellipse cx="78" cy="30" rx="11" ry="28" transform="rotate(9 78 30)" fill="#fff" stroke="#ecd3dc" stroke-width="2.5"/>
    <ellipse cx="78" cy="33" rx="5.4" ry="18" transform="rotate(9 78 33)" fill="#ffb7c9"/>
    <ellipse cx="60" cy="82" rx="34" ry="30" fill="#fff" stroke="#ecd3dc" stroke-width="2.5"/>
    ${blush(36, 92)}${blush(84, 92)}${eye(48, 78)}${eye(72, 78)}
    <ellipse cx="60" cy="87" rx="4.2" ry="3.1" fill="#ff8fab"/>
    <rect x="54" y="95" width="12" height="9" rx="2.5" fill="#fff" stroke="#e5cdd6" stroke-width="1.8"/>
    <line x1="60" y1="95" x2="60" y2="104" stroke="#e5cdd6" stroke-width="1.8"/>`,
  squirrel: () => `
    <path d="M88 104 Q116 78 104 34 Q98 12 80 20 Q96 44 82 74 Q72 94 88 104Z" fill="#e8913a" stroke="#c96f22" stroke-width="2.5"/>
    <path d="M92 96 Q108 74 100 42" fill="none" stroke="#f7c08a" stroke-width="7" stroke-linecap="round"/>
    <path d="M40 34 L34 14 L52 26Z" fill="#e8913a" stroke="#c96f22" stroke-width="2.5"/>
    <path d="M72 32 L76 12 L86 28Z" fill="#e8913a" stroke="#c96f22" stroke-width="2.5"/>
    <ellipse cx="58" cy="72" rx="33" ry="36" fill="#f2a65a" stroke="#c96f22" stroke-width="2.5"/>
    <ellipse cx="58" cy="88" rx="18" ry="20" fill="#fff3e2"/>
    ${blush(34, 74)}${blush(82, 74)}${eye(46, 64)}${eye(70, 64)}
    <ellipse cx="58" cy="73" rx="4.6" ry="3.4" fill="#8a4b1f"/>
    <path d="M50 84 Q58 89 66 84" fill="none" stroke="#8a4b1f" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="58" cy="98" rx="9" ry="11" fill="#a9743f" stroke="#7c4a21" stroke-width="2"/>
    <path d="M49 92 Q58 84 67 92Z" fill="#6fbf73"/>`,
  bird: () => `
    <path d="M30 78 Q8 84 12 100 Q28 100 38 90Z" fill="#4dabf7"/>
    <ellipse cx="62" cy="72" rx="36" ry="32" fill="#74c0fc" stroke="#4dabf7" stroke-width="2.5"/>
    <ellipse cx="66" cy="84" rx="22" ry="18" fill="#e7f5ff"/>
    <path d="M44 66 Q66 52 84 70 Q66 88 44 80Z" fill="#4dabf7" opacity="0.75"/>
    <path d="M58 40 Q56 26 44 20 M64 39 Q68 25 80 22" fill="none" stroke="#4dabf7" stroke-width="4" stroke-linecap="round"/>
    ${blush(84, 66)}${eye(76, 56, 4.6)}
    <path d="M92 60 L108 66 L92 73Z" fill="#ffb340" stroke="#e8930c" stroke-width="2"/>
    <path d="M54 104 v8 M72 104 v8" stroke="#e8930c" stroke-width="3.4" stroke-linecap="round"/>`,
  crow: () => `
    <path d="M28 80 Q4 88 10 104 Q28 102 38 90Z" fill="#343a40"/>
    <ellipse cx="62" cy="72" rx="36" ry="32" fill="#495057" stroke="#343a40" stroke-width="2.5"/>
    <ellipse cx="66" cy="84" rx="21" ry="17" fill="#868e96"/>
    <path d="M44 66 Q66 52 84 70 Q66 88 44 80Z" fill="#343a40" opacity="0.8"/>
    ${eye(76, 56, 4.6)}
    <path d="M92 58 L112 65 L92 74Z" fill="#212529"/>
    <path d="M54 104 v8 M72 104 v8" stroke="#212529" stroke-width="3.4" stroke-linecap="round"/>`,
  fish: () => `
    <path d="M26 60 Q6 38 10 60 Q6 82 26 60Z" fill="#ff8787"/>
    <ellipse cx="64" cy="60" rx="40" ry="27" fill="#ffa8a8" stroke="#fa5252" stroke-width="2.5"/>
    <path d="M52 36 Q64 24 78 34 Q66 42 52 36Z" fill="#ff8787"/>
    <path d="M58 78 Q48 92 62 96 Q70 86 58 78Z" fill="#ff8787"/>
    <path d="M44 40 Q52 60 44 80 M62 36 Q70 60 62 84" fill="none" stroke="#ffc9c9" stroke-width="4"/>
    ${blush(88, 68)}${eye(86, 54, 4.6)}
    <path d="M98 64 Q103 68 98 72" fill="none" stroke="#c92a2a" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="104" cy="34" r="5" fill="#d3f9f5" opacity="0.9"/><circle cx="112" cy="22" r="3.6" fill="#d3f9f5" opacity="0.9"/>`,
  ant: () => `
    <path d="M42 78 L30 100 M58 82 L52 104 M76 80 L84 102" stroke="#5f3d1e" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="34" cy="66" rx="20" ry="16" fill="#8a5a2b" stroke="#5f3d1e" stroke-width="2.5"/>
    <ellipse cx="62" cy="64" rx="15" ry="13" fill="#a9743f" stroke="#5f3d1e" stroke-width="2.5"/>
    <circle cx="88" cy="56" r="17" fill="#b07a45" stroke="#5f3d1e" stroke-width="2.5"/>
    <path d="M84 42 Q76 26 62 24 M94 42 Q98 24 112 20" fill="none" stroke="#5f3d1e" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="60" cy="24" r="4" fill="#5f3d1e"/><circle cx="114" cy="20" r="4" fill="#5f3d1e"/>
    ${blush(96, 62)}${eye(92, 52)}
    <path d="M94 64 Q100 67 105 62" fill="none" stroke="#5f3d1e" stroke-width="2.4" stroke-linecap="round"/>`,
  grasshopper: () => `
    <path d="M40 82 L18 104 M66 86 L58 108" stroke="#2f9e44" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M52 70 Q30 46 16 52 Q34 78 58 82Z" fill="#69db7c" stroke="#2f9e44" stroke-width="2.5"/>
    <ellipse cx="66" cy="70" rx="34" ry="19" transform="rotate(-14 66 70)" fill="#8ce99a" stroke="#2f9e44" stroke-width="2.5"/>
    <circle cx="94" cy="52" r="17" fill="#a9e8b2" stroke="#2f9e44" stroke-width="2.5"/>
    <path d="M88 38 Q78 18 60 14 M98 37 Q100 16 114 8" fill="none" stroke="#2f9e44" stroke-width="3.4" stroke-linecap="round"/>
    ${blush(100, 58)}${eye(98, 48)}
    <path d="M98 60 Q104 63 109 58" fill="none" stroke="#2b6a35" stroke-width="2.4" stroke-linecap="round"/>`,
  chick: () => `
    <ellipse cx="60" cy="74" rx="36" ry="34" fill="#ffe066" stroke="#f2c94c" stroke-width="2.5"/>
    <path d="M52 42 Q48 26 36 22 M60 40 Q60 24 50 16 M68 42 Q74 27 86 24" fill="none" stroke="#f2c94c" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M32 70 Q16 78 24 92 Q38 90 42 78Z" fill="#ffd43b"/>
    <path d="M88 70 Q104 78 96 92 Q82 90 78 78Z" fill="#ffd43b"/>
    ${blush(38, 76)}${blush(82, 76)}${eye(48, 66)}${eye(72, 66)}
    <path d="M52 74 L68 74 L60 84Z" fill="#ff922b" stroke="#e8590c" stroke-width="2"/>
    <path d="M48 108 v6 M72 108 v6" stroke="#e8590c" stroke-width="3.4" stroke-linecap="round"/>`,
  frog: () => `
    <ellipse cx="34" cy="98" rx="17" ry="10" fill="#51cf66"/>
    <ellipse cx="86" cy="98" rx="17" ry="10" fill="#51cf66"/>
    <ellipse cx="60" cy="76" rx="38" ry="31" fill="#69db7c" stroke="#37b24d" stroke-width="2.5"/>
    <ellipse cx="60" cy="88" rx="23" ry="17" fill="#e6fcf0"/>
    <circle cx="40" cy="46" r="13" fill="#69db7c" stroke="#37b24d" stroke-width="2.5"/>
    <circle cx="80" cy="46" r="13" fill="#69db7c" stroke="#37b24d" stroke-width="2.5"/>
    <circle cx="40" cy="46" r="8" fill="#fff"/><circle cx="80" cy="46" r="8" fill="#fff"/>
    ${eye(40, 47, 4.4)}${eye(80, 47, 4.4)}
    ${blush(32, 76)}${blush(88, 76)}
    <path d="M44 72 Q60 84 76 72" fill="none" stroke="#2b6a35" stroke-width="3" stroke-linecap="round"/>`,
  snail: () => `
    <path d="M22 98 Q20 78 44 74 L84 74 Q104 74 104 88 Q104 100 88 100 L34 100 Q22 100 22 98Z" fill="#ffd8a8" stroke="#e8a05c" stroke-width="2.5"/>
    <circle cx="52" cy="60" r="34" fill="#ffa8a8" stroke="#e56b6f" stroke-width="2.5"/>
    <path d="M52 34 a26 26 0 1 1 -18 44 a17 17 0 1 0 12 -28 a9 9 0 1 1 -6 14" fill="none" stroke="#fff0f0" stroke-width="5" stroke-linecap="round"/>
    <path d="M92 76 Q94 56 84 46 M102 78 Q108 60 100 48" fill="none" stroke="#e8a05c" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="83" cy="44" r="6" fill="#ffd8a8" stroke="#e8a05c" stroke-width="2"/>
    <circle cx="101" cy="46" r="6" fill="#ffd8a8" stroke="#e8a05c" stroke-width="2"/>
    ${eye(83, 44, 2.6)}${eye(101, 46, 2.6)}
    ${blush(94, 88)}
    <path d="M90 92 Q96 95 101 91" fill="none" stroke="#b06a2c" stroke-width="2.4" stroke-linecap="round"/>`,
  bee: () => `
    <ellipse cx="44" cy="38" rx="20" ry="12" transform="rotate(-28 44 38)" fill="#d3f9f5" opacity="0.9" stroke="#99e9f2" stroke-width="2"/>
    <ellipse cx="78" cy="36" rx="20" ry="12" transform="rotate(24 78 36)" fill="#d3f9f5" opacity="0.9" stroke="#99e9f2" stroke-width="2"/>
    <ellipse cx="60" cy="74" rx="34" ry="31" fill="#ffd43b" stroke="#e8a100" stroke-width="2.5"/>
    <path d="M42 48 Q50 74 42 100 M64 44 Q72 74 64 104" fill="none" stroke="#5f3d1e" stroke-width="9" opacity="0.85"/>
    ${blush(84, 76)}${eye(80, 64, 4.4)}
    <path d="M78 78 Q85 82 91 77" fill="none" stroke="#5f3d1e" stroke-width="2.6" stroke-linecap="round"/>`,
  butterfly: () => `
    <ellipse cx="34" cy="48" rx="26" ry="20" transform="rotate(-24 34 48)" fill="#b197fc" stroke="#9775fa" stroke-width="2.5"/>
    <ellipse cx="86" cy="48" rx="26" ry="20" transform="rotate(24 86 48)" fill="#b197fc" stroke="#9775fa" stroke-width="2.5"/>
    <ellipse cx="38" cy="82" rx="21" ry="16" transform="rotate(20 38 82)" fill="#ffa8c5" stroke="#f783ac" stroke-width="2.5"/>
    <ellipse cx="82" cy="82" rx="21" ry="16" transform="rotate(-20 82 82)" fill="#ffa8c5" stroke="#f783ac" stroke-width="2.5"/>
    <circle cx="34" cy="46" r="6" fill="#fff" opacity="0.85"/><circle cx="86" cy="46" r="6" fill="#fff" opacity="0.85"/>
    <ellipse cx="60" cy="68" rx="9" ry="30" fill="#5f4b8b"/>
    <circle cx="60" cy="36" r="11" fill="#5f4b8b"/>
    <path d="M54 28 Q44 12 30 10 M66 28 Q76 12 90 10" fill="none" stroke="#5f4b8b" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="29" cy="10" r="4" fill="#9775fa"/><circle cx="91" cy="10" r="4" fill="#9775fa"/>
    ${eye(56, 35, 2.6)}${eye(65, 35, 2.6)}`,
  turtle: () => `
    <ellipse cx="30" cy="96" rx="13" ry="8" fill="#8ce99a"/>
    <ellipse cx="78" cy="98" rx="13" ry="8" fill="#8ce99a"/>
    <path d="M18 92 Q20 46 62 44 Q100 46 100 92Z" fill="#51cf66" stroke="#2f9e44" stroke-width="2.5"/>
    <path d="M38 58 L62 50 L84 60 L80 84 L44 84Z" fill="#8ce99a" stroke="#2f9e44" stroke-width="2.4"/>
    <path d="M62 50 V84 M38 66 H84" stroke="#2f9e44" stroke-width="2"/>
    <circle cx="104" cy="74" r="15" fill="#a9e8b2" stroke="#2f9e44" stroke-width="2.5"/>
    ${blush(108, 80)}${eye(106, 70)}
    <path d="M104 80 Q110 83 114 79" fill="none" stroke="#2b6a35" stroke-width="2.4" stroke-linecap="round"/>`,
  sheep: () => `
    <g fill="#ffffff" stroke="#e3e8ee" stroke-width="2.5">
      <circle cx="36" cy="52" r="17"/><circle cx="58" cy="42" r="19"/><circle cx="80" cy="52" r="17"/>
      <circle cx="32" cy="76" r="16"/><circle cx="88" cy="76" r="16"/><circle cx="60" cy="84" r="19"/>
    </g>
    <ellipse cx="60" cy="68" rx="21" ry="24" fill="#ffe3d3" stroke="#e8b48f" stroke-width="2.5"/>
    <ellipse cx="38" cy="62" rx="10" ry="6" transform="rotate(-24 38 62)" fill="#ffd8c2"/>
    <ellipse cx="82" cy="62" rx="10" ry="6" transform="rotate(24 82 62)" fill="#ffd8c2"/>
    <circle cx="52" cy="48" r="10" fill="#fff"/><circle cx="68" cy="48" r="10" fill="#fff"/>
    ${blush(46, 76)}${blush(74, 76)}${eye(52, 66)}${eye(68, 66)}
    <path d="M54 78 Q60 82 66 78" fill="none" stroke="#b06a2c" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M44 102 v8 M76 102 v8" stroke="#8a5a2b" stroke-width="4.4" stroke-linecap="round"/>`,
  monkey: () => `
    <path d="M92 96 Q116 88 110 58" fill="none" stroke="#a9743f" stroke-width="7" stroke-linecap="round"/>
    <circle cx="28" cy="58" r="14" fill="#c98a54"/><circle cx="92" cy="58" r="14" fill="#c98a54"/>
    <circle cx="28" cy="58" r="7" fill="#ffe3c2"/><circle cx="92" cy="58" r="7" fill="#ffe3c2"/>
    <circle cx="60" cy="64" r="36" fill="#c98a54" stroke="#a9743f" stroke-width="2.5"/>
    <ellipse cx="60" cy="72" rx="26" ry="24" fill="#ffe3c2"/>
    <path d="M38 52 Q60 36 82 52 Q74 40 60 40 Q46 40 38 52Z" fill="#a9743f"/>
    ${blush(40, 76)}${blush(80, 76)}${eye(48, 62)}${eye(72, 62)}
    <ellipse cx="60" cy="74" rx="5" ry="3.6" fill="#e8a05c"/>
    <path d="M50 84 Q60 90 70 84" fill="none" stroke="#8a4b1f" stroke-width="2.6" stroke-linecap="round"/>`,
  elephant: () => `
    <ellipse cx="34" cy="62" rx="20" ry="27" fill="#b8c7dd" stroke="#8fa6c4" stroke-width="2.5"/>
    <ellipse cx="36" cy="64" rx="12" ry="18" fill="#ffd6e0"/>
    <ellipse cx="68" cy="66" rx="36" ry="34" fill="#c7d5e8" stroke="#8fa6c4" stroke-width="2.5"/>
    <path d="M94 66 Q108 78 102 100 Q98 112 88 108" fill="none" stroke="#a9bed8" stroke-width="13" stroke-linecap="round"/>
    ${blush(84, 78)}${eye(78, 60, 4.6)}
    <path d="M44 100 v10 M76 100 v10" stroke="#8fa6c4" stroke-width="7" stroke-linecap="round"/>`,
  fox: () => `
    <path d="M30 44 L22 12 L52 30Z" fill="#f08c3a" stroke="#d96f1e" stroke-width="2.5"/>
    <path d="M90 44 L98 12 L68 30Z" fill="#f08c3a" stroke="#d96f1e" stroke-width="2.5"/>
    <path d="M33 38 L29 22 L45 31Z" fill="#5f3d1e"/><path d="M87 38 L91 22 L75 31Z" fill="#5f3d1e"/>
    <ellipse cx="60" cy="70" rx="36" ry="34" fill="#ffa94d" stroke="#d96f1e" stroke-width="2.5"/>
    <path d="M30 72 Q44 104 60 104 Q76 104 90 72 Q76 88 60 88 Q44 88 30 72Z" fill="#fff4e6"/>
    ${blush(36, 74)}${blush(84, 74)}${eye(46, 62)}${eye(74, 62)}
    <ellipse cx="60" cy="80" rx="5.4" ry="4" fill="#3a2e39"/>
    <path d="M52 90 Q60 95 68 90" fill="none" stroke="#8a4b1f" stroke-width="2.4" stroke-linecap="round"/>`,
  tiger: () => `
    <circle cx="34" cy="36" r="14" fill="#ffa94d" stroke="#e8590c" stroke-width="2.5"/>
    <circle cx="86" cy="36" r="14" fill="#ffa94d" stroke="#e8590c" stroke-width="2.5"/>
    <circle cx="34" cy="36" r="6.4" fill="#ffd6e0"/><circle cx="86" cy="36" r="6.4" fill="#ffd6e0"/>
    <ellipse cx="60" cy="72" rx="37" ry="35" fill="#ffb35c" stroke="#e8590c" stroke-width="2.5"/>
    <path d="M60 38 v12 M42 42 l6 10 M78 42 l-6 10 M28 64 h13 M92 64 H79" stroke="#8a4b1f" stroke-width="4.4" stroke-linecap="round"/>
    <ellipse cx="60" cy="88" rx="19" ry="14" fill="#fff4e6"/>
    ${blush(36, 78)}${blush(84, 78)}${eye(46, 66)}${eye(74, 66)}
    <path d="M54 82 L66 82 L60 89Z" fill="#ff8fab"/>
    <path d="M52 94 Q60 98 68 94" fill="none" stroke="#8a4b1f" stroke-width="2.4" stroke-linecap="round"/>`,
  horse: () => `
    <path d="M38 30 Q30 66 38 92 L54 92 Q46 58 54 26Z" fill="#8a5a2b"/>
    <ellipse cx="66" cy="64" rx="32" ry="38" transform="rotate(8 66 64)" fill="#c98a54" stroke="#a9743f" stroke-width="2.5"/>
    <ellipse cx="76" cy="92" rx="20" ry="15" fill="#ffe3c2"/>
    <path d="M48 34 L42 12 L60 26Z" fill="#c98a54" stroke="#a9743f" stroke-width="2.5"/>
    <path d="M76 28 L80 8 L92 26Z" fill="#c98a54" stroke="#a9743f" stroke-width="2.5"/>
    <path d="M52 30 Q66 14 84 26 Q70 20 58 34Z" fill="#8a5a2b"/>
    ${blush(88, 74)}${eye(72, 56, 4.6)}
    <circle cx="68" cy="92" r="3.4" fill="#8a4b1f"/><circle cx="84" cy="92" r="3.4" fill="#8a4b1f"/>
    <path d="M68 101 Q76 105 84 101" fill="none" stroke="#8a4b1f" stroke-width="2.4" stroke-linecap="round"/>`,
  snake: () => `
    <path d="M26 100 Q60 82 94 100 Q104 108 92 112 L30 112 Q16 108 26 100Z" fill="#69db7c" stroke="#37b24d" stroke-width="2.5"/>
    <path d="M34 88 Q62 72 88 88" fill="none" stroke="#51cf66" stroke-width="13" stroke-linecap="round"/>
    <path d="M60 84 Q52 58 66 42" fill="none" stroke="#69db7c" stroke-width="17" stroke-linecap="round"/>
    <ellipse cx="72" cy="38" rx="21" ry="17" fill="#8ce99a" stroke="#37b24d" stroke-width="2.5"/>
    <circle cx="52" cy="96" r="4" fill="#d3f9d8"/><circle cx="74" cy="100" r="4" fill="#d3f9d8"/>
    ${blush(84, 44)}${eye(76, 34, 4.2)}
    <path d="M90 42 Q98 44 104 40 M104 40 l6 -4 M104 40 l7 2" fill="none" stroke="#ff6b81" stroke-width="2.6" stroke-linecap="round"/>`,
};

export const ANIMALS = [
  { id: 'rabbit', name: '小白兔', emoji: '🐰' },
  { id: 'squirrel', name: '小松鼠', emoji: '🐿️' },
  { id: 'bird', name: '小鸟', emoji: '🐦' },
  { id: 'crow', name: '乌鸦', emoji: '🐦‍⬛' },
  { id: 'fish', name: '小鱼', emoji: '🐟' },
  { id: 'ant', name: '蚂蚁', emoji: '🐜' },
  { id: 'grasshopper', name: '蝈蝈', emoji: '🦗' },
  { id: 'chick', name: '小鸡', emoji: '🐤' },
  { id: 'frog', name: '青蛙', emoji: '🐸' },
  { id: 'snail', name: '蜗牛', emoji: '🐌' },
  { id: 'bee', name: '蜜蜂', emoji: '🐝' },
  { id: 'butterfly', name: '蝴蝶', emoji: '🦋' },
  { id: 'turtle', name: '乌龟', emoji: '🐢' },
  { id: 'sheep', name: '小羊', emoji: '🐑' },
  { id: 'monkey', name: '小猴子', emoji: '🐒' },
  { id: 'elephant', name: '大象', emoji: '🐘' },
  { id: 'fox', name: '小狐狸', emoji: '🦊' },
  { id: 'tiger', name: '小老虎', emoji: '🐯' },
  { id: 'horse', name: '小马', emoji: '🐴' },
  { id: 'snake', name: '小蛇', emoji: '🐍' },
];

const EMOJI_TO_ANIMAL = {
  '🐰': 'rabbit', '🐇': 'rabbit', '🐿️': 'squirrel', '🐿': 'squirrel',
  '🐦': 'bird', '🕊️': 'bird', '🦅': 'bird', '🐟': 'fish', '🐠': 'fish',
  '🐜': 'ant', '🦗': 'grasshopper', '🐤': 'chick', '🐥': 'chick', '🐔': 'chick',
  '🐸': 'frog', '🐌': 'snail', '🐝': 'bee', '🦋': 'butterfly', '🐢': 'turtle',
  '🐑': 'sheep', '🐏': 'sheep', '🐒': 'monkey', '🐵': 'monkey', '🐘': 'elephant',
  '🦊': 'fox', '🐯': 'tiger', '🐅': 'tiger', '🐴': 'horse', '🐎': 'horse', '🐍': 'snake',
};
export const animalIdOfEmoji = (emoji) => EMOJI_TO_ANIMAL[emoji] || null;

export function animalGroup(id, transform = '') {
  const draw = DRAW[id];
  if (!draw) return '';
  return `<g class="animal animal-${id}" ${transform ? `transform="${transform}"` : ''}>${draw()}</g>`;
}

export function animalSvg(id, cls = '') {
  if (!DRAW[id]) return '';
  const meta = ANIMALS.find((a) => a.id === id);
  return `<svg class="animal-svg ${cls}" viewBox="0 0 120 120" role="img" aria-label="${meta ? meta.name : id}" xmlns="http://www.w3.org/2000/svg">${animalGroup(id)}</svg>`;
}
