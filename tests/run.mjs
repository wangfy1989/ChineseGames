// 语文大冒险自测：关卡/题库/绘本/宝箱/存档兼容/样式关键值
import { readFileSync } from 'node:fs';
import {
  GRADES, LEVELS, QUESTION_BANK, levelsOfGrade, makeRng, makeLevelQuestions, makeSimilar,
  makeExam, validateAnswer, slotTypesOf, optionsNoPinyin,
} from '../js/questions.js';
import { STORIES, storyById } from '../js/stories.js';
import { ANIMALS, animalSvg, animalIdOfEmoji } from '../js/animals.js';
import { renderVisual } from '../js/visuals.js';
import { PINYIN, annotate } from '../js/pinyin.js';

// store 依赖 localStorage，先 stub
const mem = {};
globalThis.localStorage = {
  getItem: (k) => (k in mem ? mem[k] : null),
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: (k) => { delete mem[k]; },
};
const { loadState, saveState, chestStatus, openChest, BADGES } = await import('../js/store.js');

let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass += 1; else { fail += 1; console.error('FAIL:', msg); } };

// 关卡结构：上册12关（拼音7+识字2+课文3）、下册10关（含1关拼音复习）
ok(GRADES.length === 2, '两张地图');
ok(levelsOfGrade(1).length === 12, `上册12关，实际${levelsOfGrade(1).length}`);
ok(levelsOfGrade(2).length === 10, `下册10关，实际${levelsOfGrade(2).length}`);
const pinyinLevels1 = levelsOfGrade(1).filter((l) => /拼音|声母|韵母|整体认读|声调/.test(l.knowledge + l.name));
ok(pinyinLevels1.length >= 7, `上册拼音关>=7，实际${pinyinLevels1.length}`);
ok(levelsOfGrade(2).some((l) => /拼音/.test(l.knowledge + l.name)), '下册含拼音复习关');
ok(new Set(LEVELS.map((l) => l.id)).size === LEVELS.length, '关卡id唯一');

// 题库校验：每关抽6题、答案唯一在选项/wordBank内、校验逻辑
let audioCount = 0;
for (const level of LEVELS) {
  for (let seed = 1; seed <= 30; seed += 1) {
    const qs = makeLevelQuestions(level, makeRng(seed * 7919));
    ok(qs.length === 6, `${level.id} 每关6题`);
    ok(new Set(qs.map((q) => q.id)).size === 6, `${level.id} 题目不重复`);
    for (const q of qs) {
      ok(!!q.stem && !!q.explanation && !!q.hint && !!q.answerText, `${level.id} 题字段齐全`);
      ok(q.grade === level.grade && q.levelId === level.id, `${level.id} 题归属正确`);
      if (q.audio) audioCount += 1;
      if (q.type === 'choice') {
        ok(Array.isArray(q.options) && q.options.length === 4, `${level.id} 选择题4选项`);
        ok(q.options.filter((o) => o === q.answer).length === 1, `${level.id} 答案唯一在选项内: ${q.stem}`);
        ok(validateAnswer(q, q.answer).ok, `${level.id} 正确答案校验通过`);
        ok(!validateAnswer(q, '__wrong__').ok, `${level.id} 错误答案校验不通过`);
      } else if (q.type === 'fill') {
        const answers = q.parts.filter((p) => p.slot).map((p) => p.answer);
        ok(answers.length >= 1, `${level.id} 填空有方框`);
        for (const a of answers) ok((q.wordBank || []).includes(a), `${level.id} 填空答案在选字区: ${a}`);
        ok(slotTypesOf(q).length === answers.length, `${level.id} slotTypes一致`);
        ok(validateAnswer(q, answers).ok, `${level.id} 填空正确答案校验通过`);
        ok(validateAnswer(q, answers.map(() => '')).reason === 'incomplete', `${level.id} 空填 incomplete`);
      } else {
        ok(false, `${level.id} 未知题型 ${q.type}`);
      }
    }
  }
  const sim = makeSimilar(makeLevelQuestions(level, makeRng(42))[0], makeRng(7));
  ok(sim && sim.levelId === level.id, `${level.id} 同类题同关卡`);
}
ok(audioCount > 100, `听音题数量充足（抽样累计${audioCount}）`);

// 模拟试卷
for (const grade of [1, 2]) {
  const quiz = makeExam({ grade, scope: 'all', mode: 'quiz', rng: makeRng(11) });
  ok(quiz.questions.length === 10, `学期${grade} 小测10题`);
  ok(quiz.questions.reduce((s, q) => s + q.score, 0) === 100, `学期${grade} 小测100分`);
  ok(quiz.bonus && quiz.bonus.score === 10, `学期${grade} 附加题10分`);
  const formal = makeExam({ grade, scope: 'all', mode: 'formal', rng: makeRng(13) });
  ok(formal.questions.length === 20, `学期${grade} 正式卷20题`);
  ok(formal.questions.reduce((s, q) => s + q.score, 0) === 100, `学期${grade} 正式卷100分`);
  const sections = new Set(formal.questions.map((q) => q.section));
  ok(sections.size >= 4, `学期${grade} 大题结构丰富: ${[...sections].join('/')}`);
}

// 绘本：20本、页数、理解题、寓意、红线词
const EXPECTED = ['守株待兔','亡羊补牢','揠苗助长','画蛇添足','井底之蛙','刻舟求剑','掩耳盗铃','自相矛盾','龟兔赛跑','狼来了','猴子捞月','盲人摸象','叶公好龙','买椟还珠','南辕北辙','对牛弹琴','望梅止渴','狐假虎威','杯弓蛇影','塞翁失马'];
ok(STORIES.length === 20, '20本绘本');
ok(STORIES.map((s) => s.title).join(',') === EXPECTED.join(','), '绘本清单与顺序');
const BANNED = ['杀', '血', '死', '打死', '吃掉', '恐怖', '鬼', '赌', '偷钱'];
for (const st of STORIES) {
  ok(st.pages.length >= 4 && st.pages.length <= 6, `${st.title} 4-6页`);
  ok(st.questions.length === 2, `${st.title} 2道理解题`);
  ok(!!st.moral && st.moral.length >= 6, `${st.title} 寓意非空`);
  ok(!!st.emoji && !!st.color, `${st.title} 封面字段`);
  for (const p of st.pages) ok(!!p.text && !!p.scene, `${st.title} 每页文字+场景`);
  for (const q of st.questions) {
    ok(q.options.length === 4 && q.options.filter((o) => o === q.answer).length === 1, `${st.title} 理解题答案唯一`);
  }
  const allText = st.pages.map((p) => p.text).join('') + st.moral;
  for (const w of BANNED) ok(!allText.includes(w), `${st.title} 无红线词「${w}」`);
  ok(storyById(st.id) === st, `${st.title} storyById`);
}

// 小动物 SVG
ok(ANIMALS.length >= 12, `小动物种类>=12，实际${ANIMALS.length}`);
for (const a of ANIMALS) ok(animalSvg(a.id).includes('<svg'), `动物SVG ${a.name}`);
ok(animalIdOfEmoji('🐰') === 'rabbit' && animalIdOfEmoji('🐸') === 'frog', 'emoji映射动物');
ok(renderVisual({ kind: 'scene', text: '🌳🐰🥕' }).includes('animal-rabbit'), '绘本场景含手绘小白兔');
ok(renderVisual({ kind: 'animal', animal: 'squirrel' }).includes('animal-squirrel'), 'animal配图');
ok(renderVisual({ kind: 'char', text: '山' }).includes('山'), '田字格配图');
ok(renderVisual(null) === '', '空配图');

// 宝箱逻辑 + 旧存档兼容（独立key）
let state = loadState();
ok(state.diamonds === 0 && state.stories && typeof state.stories === 'object', '新存档默认值');
for (const l of levelsOfGrade(1)) state.levels[l.id] = { stars: 2, plays: 1 };
let st = chestStatus(state, LEVELS, 1);
ok(st.unlocked && st.reward === 10 + 24, `上册宝箱解锁奖励${st.reward}`);
const opened = openChest(state, LEVELS, 1);
ok(opened.ok && state.diamonds === 34, '开箱钻石入账');
ok(!openChest(state, LEVELS, 1).ok && state.diamonds === 34, '宝箱只能开一次');
ok(!openChest(state, LEVELS, 2).ok, '下册未通关宝箱上锁');
saveState(state);
ok('chinese-g1-v1' in mem, '独立localStorage key chinese-g1-v1');
mem['chinese-g1-v1'] = JSON.stringify({ coins: 50, levels: {} }); // 旧存档无新字段
state = loadState();
ok(state.coins === 50 && state.diamonds === 0 && state.stories && state.settings.sound === true, '旧存档兼容补齐');
ok(BADGES.some((b) => b.id === 'story-20'), '绘本徽章');

// 拼音覆盖：关卡名/绘本标题用字
let missing = 0;
const sample = LEVELS.map((l) => l.name + l.knowledge).join('') + STORIES.map((s) => s.title).join('');
for (const ch of sample) if (/[\u4e00-\u9fff]/.test(ch) && !PINYIN[ch]) missing += 1;
ok(missing === 0, `拼音覆盖关卡/绘本用字，缺${missing}`);
ok(annotate('语文').includes('<ruby>'), '拼音标注ruby');

// 样式/框架关键值
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
ok(css.includes('100dvh'), '一页显示100dvh');
ok(/rt\s*\{[^}]*max\(14px/.test(css) || css.includes('max(14px'), '拼音>=14px');
ok(css.includes('.bookshelf') && css.includes('.story-text'), '绘本馆样式');
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
ok(app.includes('showCorrectOverlay') && app.includes('CHECK_HOLD_MS'), '大√飞入气泡');
ok(app.includes('playPinyinAudio') && app.includes('audio-cmn') && !app.includes('speechSynthesis'), '真人发音无机器朗读');
ok(app.includes('PINYIN_TEACHING_AUDIO') && app.includes("ong:'weng1'") && app.includes("zh:'zhi1'"), '拼音教学代表音映射完整');
ok(app.includes('CC BY-SA 4.0') && app.includes('Chen Wang'), '家长页发音署名');
// display 不得泄题：选择题 display 不得等于答案（分析类白名单：音节中找声母/韵母、拼读、笔画偏旁等 display 为题干对象）
const LEAK_WHITELIST = /它的声母|它的韵母|拼在一起|几画|第一笔|偏旁|反义词|几个数字|嘴巴|特殊韵母/;
let leaks = 0;
for (const qs of Object.values(QUESTION_BANK)) for (const q of qs) {
  if (q.type === 'choice' && q.display && q.display === q.answer && !LEAK_WHITELIST.test(q.stem)) leaks += 1;
  if (q.audio && q.display && /[a-züāáǎàēéěèīíǐìōóǒòūúǔù]/.test(q.display)) leaks += 1; // 听音题不展示目标拼音
}
ok(leaks === 0, `display不泄题，泄题${leaks}道`);
// 选项拼音不泄题：看拼音/听音选汉字等识字题，选项与选字区强制不标拼音
//（如看拼音 bā 选汉字，选项“八”若标 bā，孩子对拼音就能选，不考察识字）
const allQuestions = Object.values(QUESTION_BANK).flat();
const noPyQuestions = allQuestions.filter((q) => q.optionsNoPinyin);
ok(noPyQuestions.length === 107, `optionsNoPinyin标记覆盖107道，实际${noPyQuestions.length}`);
for (const q of allQuestions) {
  const mustHide = /^看拼音，选出正确的(汉字|词语)。$/.test(q.stem)
    || (!!q.audio && /选出听到的汉字/.test(q.stem));
  if (mustHide) ok(q.optionsNoPinyin === true && optionsNoPinyin(q), `识字题标记不标选项拼音: ${q.stem} ${q.display || q.audio}`);
  ok(optionsNoPinyin(q) === !!q.optionsNoPinyin, `题库标记与判定一致: ${q.id}`);
  if (q.optionsNoPinyin) {
    // 模拟渲染：强制 annotate(..., false)，选项/选字区不得出现 ruby 拼音
    for (const o of (q.type === 'choice' ? q.options : q.wordBank)) {
      ok(!annotate(o, false).includes('<ruby>'), `选项渲染无拼音: ${q.id} ${o}`);
    }
  }
}
// 不泄题的题型保留选项拼音：看汉字选拼音（选项是拼音本身）、组词/反义词/量词、看图/听音选拼音
for (const pat of [/看(汉字|词语)，选出正确的拼音/, /选字组词/, /填反义词/, /填上合适的量词/, /看图，选出正确的拼音/, /选出听到的拼音/]) {
  const qs = allQuestions.filter((q) => pat.test(q.stem));
  ok(qs.length > 0 && qs.every((q) => !q.optionsNoPinyin && !optionsNoPinyin(q)), `保留选项拼音不误标: ${pat}`);
}
// 旧错题存档无标记字段时按题干判定兜底（错题重练/试卷共用 answerArea）
ok(optionsNoPinyin({ stem: '看拼音，选出正确的汉字。', display: 'bā', options: ['爬', '妈', '发', '八'] }), '旧存档看拼音选汉字兜底判定');
ok(optionsNoPinyin({ stem: '点喇叭听一听，选出听到的汉字。', audio: '妈，mā', options: ['妈', '爬'] }), '旧存档听音选汉字兜底判定');
ok(app.includes('optionsNoPinyin(q) ? (t) => annotate(t, false) : py')
  && app.includes('${optionPy(o)}') && app.includes('${optionPy(k)}'), 'answerArea强制选项/选字区不标拼音');
ok(app.includes('showExplain'), '提交与看解析分开');
ok(app.includes('语文大冒险'), '独立项目名');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
ok(sw.includes('chinese-v5') && sw.includes('AUDIO_CACHE') && sw.includes('stories.js') && sw.includes('animals.js'), 'SW v5独立缓存含绘本/动物');
ok(app.includes("APP_VERSION = 'v5 · 2026-12-29'"), '版本号v5');
const manifest = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
ok(manifest.name.includes('语文'), 'manifest独立');

// v4：去掉地图装饰动物排，吉祥物换小松鼠松松
ok(!app.includes('map-animals') && !app.includes('theme.animals'), '地图无装饰小动物排');
ok(!css.includes('.map-animals'), 'CSS无地图装饰排样式');
ok(app.includes('function mascotSvg') && app.includes('mascot-tail') && app.includes('松松') && !app.includes('bunnySvg') && !app.includes('算算'), '吉祥物为小松鼠松松');
ok((app.match(/mascotSvg\(/g) || []).length >= 8, '吉祥物覆盖首页/logo/气泡/通关/成绩单/错题本/绘本');
const icon = readFileSync(new URL('../icons/icon.svg', import.meta.url), 'utf8');
ok(icon.includes('小松鼠大尾巴') && icon.includes('抱松果') && !icon.includes('小白兔'), '图标为松鼠头像');
ok(css.includes('.mascot-row.happy .mascot-face') && css.includes('.mascot-row.shake .mascot-face'), '答对跳/答错摇头动画保留');

// v5：答题页整页滚动（同步数学版 v10，iPad mini 6 实机确认）+ SW 网络优先
const v5css = css.slice(css.indexOf('v5：答题页整页滚动'));
ok(v5css.length > 100 && css.indexOf('v5：答题页整页滚动') > css.indexOf('.bookshelf'), 'v5样式段在绘本馆样式之后（覆盖优先级）');
for (const [name, needle] of [
  ['整页滚动', '.play-page {\n  overflow-y: auto;'],
  ['触摸纵向滚动', '.play-page *, .exam-page * { touch-action: pan-y pinch-zoom; }'],
  ['题目卡不收缩不内部滚动', '.play-page .question-card {\n  flex: 1 0 auto; min-height: min-content;\n  overflow: visible;'],
  ['提交按钮吸底', '.play-actions {\n  position: sticky; bottom: 0;'],
  ['按钮区基础样式', '.play-actions {\n  flex: none; margin-top: 0; z-index: 6;\n  background: #fff;'],
  ['气泡不内部滚动', '.play-page .speech, .play-page .hint-box {\n  max-height: none; overflow: visible;'],
  ['试卷整页滚动', '.exam-page {\n  overflow-y: auto;'],
  ['试卷题目卡不内部滚动', '.exam-main .question-card {\n  flex: none; min-height: min-content; overflow: visible;'],
  ['横屏网格无actions区', '"meta meta"\n      "prompt prompt"\n      "visual answer"\n      "hint answer"'],
]) ok(`v5 ${name}`, (name === '按钮区基础样式' ? css : v5css).includes(needle), needle);
ok(app.includes('})}\n    <div class="actions center play-actions">'), 'v5 答题页按钮在题目卡外');
ok(app.includes('</section>\n    <div class="actions center play-actions">'), 'v5 绘本小问题按钮在题目卡外');
ok((app.match(/actions center play-actions/g) || []).length === 2, 'v5 play-actions 共2处（答题+绘本小问题）');
ok(sw.includes('网络优先') && !sw.includes('先用缓存快速打开'), 'v5 SW网络优先');
ok(sw.includes("const AUDIO_CACHE = 'chinese-audio-v1'") && sw.includes('raw.githubusercontent.com/hugolpz/audio-cmn/')
  && sw.includes('k !== CACHE && k !== AUDIO_CACHE'), 'v5 真人音频cache-first与AUDIO_CACHE保留');

console.log(`\n结果：通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
