(() => {
  const C = window.CHAPTERS || [];
  const app = document.getElementById("app");
  const KEY = "math-learn-state-v2";

  // 索引全量题库
  const QMAP = {};
  const ALL_QS = [];
  C.forEach((ch) => {
    ch.questions.forEach((q) => {
      QMAP[q.id] = { q, ch };
      ALL_QS.push({ q, ch });
    });
  });
  const TF_LIST = (window.EXAM_BANK && window.EXAM_BANK.TF_QUESTIONS) || [];
  TF_LIST.forEach((q) => {
    const ch = C.find((c) => c.id === q.unit) || { id: q.unit, title: q.unit, icon: "📝", questions: [] };
    QMAP[q.id] = { q, ch };
  });

  // ---------- 持久化状态 ----------
  const defaultState = () => ({
    xp: 0,
    coins: 0,
    bestCombo: 0,
    arcadeBest: 0,
    totalAnswered: 0,
    totalRight: 0,
    monstersDefeated: 0,
    muted: false,
    equipped: "none",
    owned: ["none"],
    mastered: {},
    lessonSeen: {},
    lastRoundIds: {},
    mistakes: {}, // { [qid]: { id, chId, wrongCount, lastWrong, lastAt } }
    dailyLogs: {}, // { "YYYY-MM-DD": { answered, right, wrong, units, types, topics, items } }
    examBest: {},
    examHistory: [],
    examDraft: null,
    examRecent: { full: { last: [], older: [] }, quiz: { last: [], older: [] } }
  });

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "null");
      const st = raw ? Object.assign(defaultState(), raw) : defaultState();
      if (!st.dailyLogs || typeof st.dailyLogs !== "object") st.dailyLogs = {};
      if (!st.examBest || typeof st.examBest !== "object") st.examBest = {};
      if (!Array.isArray(st.examHistory)) st.examHistory = [];
      st.examHistory = st.examHistory.filter((rec) => rec && typeof rec === "object").slice(0, 50);
      st.examHistory.forEach((rec, idx) => {
        if (!rec.id) rec.id = "legacy_" + (rec.at || 0) + "_" + idx;
      });
      if (!st.examRecent || typeof st.examRecent !== "object") {
        st.examRecent = { full: { last: [], older: [] }, quiz: { last: [], older: [] } };
      }
      ["full", "quiz"].forEach((mode) => {
        if (!st.examRecent[mode] || typeof st.examRecent[mode] !== "object") {
          st.examRecent[mode] = { last: [], older: [] };
        }
        if (!Array.isArray(st.examRecent[mode].last)) st.examRecent[mode].last = [];
        if (!Array.isArray(st.examRecent[mode].older)) st.examRecent[mode].older = [];
      });
      return st;
    } catch {
      return defaultState();
    }
  }
  let S = loadState();
  function persistState() {
    localStorage.setItem(KEY, JSON.stringify(S));
  }
  const save = () => {
    try {
      persistState();
      return true;
    } catch (err) {
      const hist = Array.isArray(S.examHistory) ? S.examHistory : [];
      while (hist.length > 1) {
        hist.pop();
        try { persistState(); return true; } catch (e) {}
      }
      for (let i = hist.length - 1; i >= 0; i--) {
        if (hist[i] && hist[i].details) {
          delete hist[i].details;
          try { persistState(); return true; } catch (e) {}
        }
      }
      return false;
    }
  };

  // ---------- 等级、装扮、勋章配置 ----------
  const LEVELS = [
    { lv: 1, xp: 0, title: "🌱 数学小萌新" },
    { lv: 2, xp: 100, title: "✏️ 算术小能手" },
    { lv: 3, xp: 250, title: "🔍 推理小侦探" },
    { lv: 4, xp: 450, title: "🧙 分数魔法师" },
    { lv: 5, xp: 700, title: "🚀 数学大冒险家" },
    { lv: 6, xp: 1000, title: "👑 超级数学王" }
  ];
  function getLevel(xp) {
    let cur = LEVELS[0], next = LEVELS[1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i].xp) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100)) : 100;
    return { cur, next, pct };
  }

  const ACCESSORIES = [
    { id: "none", name: "原味小萌龙", icon: "🦖", price: 0 },
    { id: "grad", name: "小博士帽", icon: "🎓", price: 30 },
    { id: "bow", name: "幸运蝴蝶结", icon: "🎀", price: 40 },
    { id: "shades", name: "酷炫墨镜", icon: "🕶️", price: 60 },
    { id: "wizard", name: "魔法师帽", icon: "🧙", price: 80 },
    { id: "crown", name: "数学小皇冠", icon: "👑", price: 120 },
    { id: "astro", name: "太空小头盔", icon: "🚀", price: 150 }
  ];

  const BADGES = [
    { id: "first", icon: "🌟", name: "初露锋芒", desc: "答对第 1 道题", check: () => S.totalRight >= 1 },
    { id: "combo3", icon: "🔥", name: "手感火热", desc: "达成 3 连击", check: () => S.bestCombo >= 3 },
    { id: "combo5", icon: "⚡", name: "无敌连击", desc: "达成 5 连击", check: () => S.bestCombo >= 5 },
    { id: "slayer", icon: "⚔️", name: "错题克星", desc: "消灭 1 只错题怪", check: () => S.monstersDefeated >= 1 },
    { id: "arcade", icon: "⏱️", name: "极速先锋", desc: "极速挑战得 30 分以上", check: () => S.arcadeBest >= 30 },
    { id: "q30", icon: "📚", name: "勤学小达人", desc: "累计掌握 30 道题", check: () => Object.keys(S.mastered).length >= 30 },
    { id: "fashion", icon: "🎨", name: "时尚萌宠", desc: "解锁 1 件萌宠装扮", check: () => S.owned.length >= 2 },
    { id: "explorer", icon: "🗺️", name: "全章探险家", desc: "全部 " + C.length + " 个章节都练过", check: () => C.every((ch) => ch.questions.some((q) => S.mastered[q.id])) }
  ];

  // ---------- Web Audio API 离线合成音效 ----------
  let actx = null;
  function audio() {
    if (S.muted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) actx = new AC();
      if (actx.state === "suspended") actx.resume();
      return actx;
    } catch { return null; }
  }
  function tone(freq, dur, type = "sine", vol = 0.14, delay = 0) {
    const ctx = audio();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + delay;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch {}
  }
  const SFX = {
    click() { tone(520, 0.05, "triangle", 0.07); },
    correct(combo = 1) {
      const base = 523.25 * Math.pow(1.06, Math.min(combo - 1, 6));
      tone(base, 0.13, "sine", 0.15, 0);
      tone(base * 1.25, 0.18, "triangle", 0.15, 0.08);
      if (combo >= 3) tone(base * 1.5, 0.22, "sine", 0.14, 0.16);
    },
    wrong() {
      tone(240, 0.14, "sawtooth", 0.08, 0);
      tone(185, 0.2, "triangle", 0.09, 0.1);
    },
    coin() {
      tone(987.77, 0.09, "sine", 0.13, 0);
      tone(1318.5, 0.18, "sine", 0.13, 0.07);
    },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, "triangle", 0.15, i * 0.09));
    }
  };

  // ---------- 彩纸 & 飘字特效 ----------
  function showToast(text) {
    const el = document.createElement("div");
    el.className = "float-toast";
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }
  function burstConfetti(count = 24) {
    const colors = ["#ff5252", "#ffca28", "#66bb6a", "#42a5f5", "#ab47bc", "#ff7043"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      el.style.left = (25 + Math.random() * 50) + "vw";
      el.style.top = (25 + Math.random() * 20) + "vh";
      el.style.background = colors[i % colors.length];
      el.style.setProperty("--dx", ((Math.random() - 0.5) * 260) + "px");
      el.style.setProperty("--dy", (120 + Math.random() * 220) + "px");
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1150);
    }
  }

  // ---------- 萌宠小萌龙 SVG & 错题怪 SVG ----------
  function mascotSvg(mood = "idle", size = 76) {
    const acc = S.equipped || "none";
    let eyes = '<circle cx="36" cy="46" r="4.5" fill="#263238"/><circle cx="37.5" cy="44.5" r="1.5" fill="#fff"/><circle cx="60" cy="46" r="4.5" fill="#263238"/><circle cx="61.5" cy="44.5" r="1.5" fill="#fff"/>';
    let mouth = '<path d="M42 56 Q48 62 54 56" fill="none" stroke="#263238" stroke-width="2.6" stroke-linecap="round"/>';
    let extra = "";
    if (mood === "happy" || mood === "victory") {
      eyes = '<path d="M31 46 Q36 40 41 46" fill="none" stroke="#263238" stroke-width="3" stroke-linecap="round"/><path d="M55 46 Q60 40 65 46" fill="none" stroke="#263238" stroke-width="3" stroke-linecap="round"/>';
      mouth = '<path d="M40 55 Q48 65 56 55 Z" fill="#ff7043" stroke="#263238" stroke-width="2"/>';
      extra = '<text x="10" y="26" font-size="14">✨</text><text x="76" y="24" font-size="14">⭐</text>';
    } else if (mood === "fire") {
      eyes = '<circle cx="36" cy="46" r="5" fill="#e65100"/><circle cx="37.5" cy="44.5" r="1.8" fill="#fff"/><circle cx="60" cy="46" r="5" fill="#e65100"/><circle cx="61.5" cy="44.5" r="1.8" fill="#fff"/>';
      mouth = '<path d="M39 54 Q48 65 57 54 Z" fill="#ffca28" stroke="#263238" stroke-width="2"/>';
      extra = '<text x="6" y="24" font-size="15">🔥</text><text x="74" y="24" font-size="15">🔥</text>';
    } else if (mood === "encourage") {
      mouth = '<path d="M43 58 Q48 54 53 58" fill="none" stroke="#263238" stroke-width="2.4" stroke-linecap="round"/>';
      extra = '<path d="M74 36 Q78 44 74 47 Q70 44 74 36 Z" fill="#4fc3f7"/>';
    }

    let hat = "";
    if (acc === "grad") hat = '<polygon points="22,22 48,12 74,22 48,31" fill="#37474f"/><rect x="36" y="23" width="24" height="7" fill="#263238"/><line x1="72" y1="22" x2="75" y2="34" stroke="#ffca28" stroke-width="2.5"/>';
    else if (acc === "bow") hat = '<polygon points="36,20 48,26 36,32" fill="#f06292"/><polygon points="60,20 48,26 60,32" fill="#f06292"/><circle cx="48" cy="26" r="4.5" fill="#ec407a"/>';
    else if (acc === "shades") hat = '<rect x="26" y="40" width="19" height="11" rx="4" fill="#263238"/><rect x="51" y="40" width="19" height="11" rx="4" fill="#263238"/><line x1="45" y1="45" x2="51" y2="45" stroke="#263238" stroke-width="3"/>';
    else if (acc === "wizard") hat = '<polygon points="26,26 48,3 70,26" fill="#5e35b1"/><ellipse cx="48" cy="26" rx="26" ry="5" fill="#4527a0"/><text x="43" y="21" font-size="10" fill="#ffd54f">★</text>';
    else if (acc === "crown") hat = '<polygon points="30,27 33,12 42,21 48,9 54,21 63,12 66,27" fill="#ffca28" stroke="#f57f17" stroke-width="2"/>';
    else if (acc === "astro") hat = '<circle cx="48" cy="49" r="33" fill="rgba(179,229,252,.22)" stroke="#4fc3f7" stroke-width="3"/>';

    const cls = mood === "happy" || mood === "fire" || mood === "victory" ? "mascot-svg bounce" : mood === "encourage" ? "mascot-svg shake" : "mascot-svg";
    return '<svg class="' + cls + '" viewBox="0 0 96 96" width="' + size + '" height="' + size + '">' +
      '<ellipse cx="48" cy="87" rx="24" ry="5" fill="rgba(0,0,0,.09)"/>' +
      '<path d="M26 70 Q15 66 19 56" fill="none" stroke="#66bb6a" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="48" cy="54" r="28" fill="#81c784" stroke="#2e7d32" stroke-width="2.5"/>' +
      '<ellipse cx="48" cy="64" rx="16" ry="13" fill="#fff9c4"/>' +
      '<circle cx="29" cy="53" r="4.5" fill="#ffab91" opacity=".7"/><circle cx="67" cy="53" r="4.5" fill="#ffab91" opacity=".7"/>' +
      '<circle cx="38" cy="28" r="5" fill="#66bb6a" stroke="#2e7d32" stroke-width="2"/><circle cx="58" cy="28" r="5" fill="#66bb6a" stroke="#2e7d32" stroke-width="2"/>' +
      eyes + mouth + hat + extra + '</svg>';
  }

  function monsterSvg(size = 44) {
    return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '">' +
      '<circle cx="32" cy="36" r="22" fill="#ff8a65" stroke="#bf360c" stroke-width="2.5"/>' +
      '<polygon points="16,20 22,8 27,20" fill="#ff7043" stroke="#bf360c" stroke-width="2"/>' +
      '<polygon points="37,20 42,8 48,20" fill="#ff7043" stroke="#bf360c" stroke-width="2"/>' +
      '<circle cx="24" cy="34" r="4.5" fill="#fff"/><circle cx="25" cy="34" r="2.2" fill="#263238"/>' +
      '<circle cx="40" cy="34" r="4.5" fill="#fff"/><circle cx="39" cy="34" r="2.2" fill="#263238"/>' +
      '<path d="M23 46 Q32 41 41 46" fill="none" stroke="#bf360c" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>';
  }

  // ---------- 工具函数 ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const frac = (n, d) => '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>';
  const rich = (s) => esc(s).replace(/(\d+)\/(\d+)/g, (_, a, b) => frac(a, b));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function roundSize(len) {
    if (len >= 18) return 8;
    if (len >= 10) return 6;
    if (len >= 7) return 5;
    return len;
  }

  // 为单道题构造运行时题面（对非固定顺序选择题打乱选项顺序）
  function prepareQuestion(q) {
    if (q.type !== "choice" || q.noShuffle) {
      return Object.assign({}, q);
    }
    const indexed = q.options.map((text, idx) => ({ text, isAns: idx === q.answer }));
    const sh = shuffle(indexed);
    return Object.assign({}, q, {
      options: sh.map((x) => x.text),
      answer: sh.findIndex((x) => x.isAns)
    });
  }

  // 为章节随机抽题：优先抽取上一轮未出现过的题，保证“重新做本章”立刻换新题！
  function drawChapterRound(ch) {
    const size = roundSize(ch.questions.length);
    const prev = new Set(S.lastRoundIds[ch.id] || []);
    const fresh = shuffle(ch.questions.filter((q) => !prev.has(q.id)));
    const old = shuffle(ch.questions.filter((q) => prev.has(q.id)));
    const picked = fresh.concat(old).slice(0, size);
    S.lastRoundIds[ch.id] = picked.map((q) => q.id);
    save();
    return picked.map(prepareQuestion);
  }

  function chapterStats(ch) {
    let mastered = 0;
    ch.questions.forEach((q) => { if (S.mastered[q.id]) mastered++; });
    return { mastered, total: ch.questions.length };
  }
  function stars(s) {
    if (!s.mastered) return "";
    const r = s.mastered / s.total;
    return r >= 0.85 ? "★★★" : r >= 0.45 ? "★★☆" : "★☆☆";
  }

  function formatAnswer(q) {
    if (q.type === "choice") return rich(q.options[q.answer]);
    if (q.type === "tf") return q.answer ? "对" : "错";
    if (q.type === "fraction") return frac(q.answer[0], q.answer[1]);
    return esc(q.answer + (q.unit ? " " + q.unit : ""));
  }

  function checkAnswer(q, userVal) {
    if (q.type === "choice") return userVal === q.answer;
    if (q.type === "tf") return userVal === q.answer;
    if (q.type === "number") return Math.abs(userVal - q.answer) < 1e-6;
    if (q.type === "fraction") {
      const [n, d] = userVal;
      const [an, ad] = q.answer;
      return d > 0 && n * ad === an * d;
    }
    return false;
  }

  function recordOutcome(q, chId, correct, userText, isMistakeReview = false) {
    S.totalAnswered++;
    if (correct) {
      S.totalRight++;
      S.mastered[q.id] = true;
      if (isMistakeReview && S.mistakes[q.id]) {
        delete S.mistakes[q.id];
        S.monstersDefeated++;
      }
    } else {
      const prev = S.mistakes[q.id];
      S.mistakes[q.id] = {
        id: q.id,
        chId,
        wrongCount: (prev ? prev.wrongCount : 0) + 1,
        lastWrong: userText || "",
        lastAt: Date.now()
      };
    }
    recordDailyAnswer(q, chId, correct);
    save();
  }

  // ---------- 今日答题记录（按本地日期，保留最近 7 天） ----------
  const TYPE_NAMES = { choice: "选择题", number: "填空计算题", fraction: "分数题", tf: "判断题" };
  const UNIT_TIPS = {
    observe: "观察物体时先分清从前、后、左、右、上面看到的形状；纸盒展开图要数清 6 个面，相对的面展开后不相邻。",
    mixed: "混合运算记住：有小括号先算括号里面；没有括号时先乘除、后加减。列竖式时个位对齐，注意进位和退位。",
    length: "长度单位换算先统一单位：1 厘米 = 10 毫米，1 分米 = 10 厘米，1 米 = 10 分米，1 千米 = 1000 米。",
    mass: "质量单位先统一再比较：1 千克 = 1000 克，1 吨 = 1000 千克。轻的用克，较重用千克，很重用吨。",
    multiply: "多位数乘一位数要列竖式，从个位乘起，满几十就向前一位进几；积的末尾有 0 时先看因数末尾的 0。",
    coding: "数字编码按位数分段读：身份证第 7～14 位是出生日期，按年年月月日日排列，不要把月份和日期看反。",
    lines: "数线段按顺序从一端数到另一端，不重复不遗漏；角的大小只看两边张开的程度，和边的长短无关。",
    fraction: "认识分数先确认是不是平均分，再看取了几份。比较或加减时，先看分母是否相同，相同才好直接比分子。",
    review: "数量关系应用题先画线段图，分清每份数、份数和总数，再列式：每份数 × 份数 = 总数。",
    combo: "搭配问题：分步完成用乘法（又要选上衣又要选下装）；分类任选其一用加法。先列表或画图，避免漏配。",
    guangdong: "真题里常考单位换算，计算或比较前先统一单位；断尺量长度要用右端刻度减去左端刻度。",
    thinking: "思维题先读清问题：容斥要去掉重复计算的部分；倒推时步骤反过来；行程题只算实际行驶时间。",
    starmission: "有余数的分组要用进一法；围栏一周的长度就是周长；倒推能量块时，每一步都按原来相反的顺序算。"
  };
  const TOPIC_TIPS = {
    "测量": "测量题先统一单位再计算。断尺不是从 0 刻度开始，要用结束刻度减去开始刻度。",
    "质量": "克和千克先换成同一单位：1000 克 = 1 千克，再比较或计算。",
    "多位数乘一位数": "列竖式从个位乘起，哪一位乘得的积满几十，就向前一位进几。",
    "混合运算": "有括号先算括号；没有括号先乘除后加减，同级运算从左往右。",
    "应用题": "应用题先找出已知条件和问题，能画线段图就先画图，再分步列式。",
    "线和角": "角的大小只与两边张开程度有关；数射线时每个点向左右各有 1 条。",
    "数字编码": "编码按从左到右分段，出生日期是年 4 位 + 月 2 位 + 日 2 位。",
    "容斥问题": "至少参加一项 = A + B − 都参加。切忌把交集再除以 2 加回去。",
    "逆向推理": "从最后结果往前推，原来“先一半再多取 n”，倒推就要“先加 n 再乘 2”。",
    "时间与行程": "路程 = 速度 × 实际行驶时间，中间休息不计入路程。",
    "计算与关系": "先统一单位或看清“比多少、多多少”，列竖式注意退位。",
    "周长与图形": "长方形周长 = (长 + 宽) × 2，围栏一周就是周长。",
    "逻辑与生活": "“或”表示满足其中一个条件即可；观察立体要选定一个方向再数。",
    "数列与24点": "每张牌只能用一次；找数列规律先看相邻两项怎样变化。"
  };

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function localDateKey(d) {
    const x = d || new Date();
    return x.getFullYear() + "-" + pad2(x.getMonth() + 1) + "-" + pad2(x.getDate());
  }
  function shiftDateKey(daysAgo) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return localDateKey(d);
  }
  function emptyBucket(id, name, extra) {
    return Object.assign({ id: id, name: name, answered: 0, right: 0, wrong: 0 }, extra || {});
  }
  function emptyDayLog() {
    return { answered: 0, right: 0, wrong: 0, units: {}, types: {}, topics: {}, items: [] };
  }
  function pruneDailyLogs() {
    if (!S.dailyLogs || typeof S.dailyLogs !== "object") S.dailyLogs = {};
    const keep = {};
    for (let i = 0; i < 7; i++) keep[shiftDateKey(i)] = true;
    Object.keys(S.dailyLogs).forEach((k) => {
      if (!keep[k]) delete S.dailyLogs[k];
    });
  }
  function topicOf(q, ch) {
    const src = String((q && q.src) || "");
    const tagged = src.match(/^【([^】]+)】\s*(.*)$/);
    if (tagged) {
      const tag = tagged[1];
      const rest = tagged[2] || "";
      if (rest.indexOf("·") >= 0) return rest.split("·")[0].trim();
      if (!/广东真题|易错/.test(tag)) return tag;
      if (rest) return rest.trim();
      return tag;
    }
    if (src.indexOf("练习卷") === 0) return "练习卷补充题";
    return (ch && ch.lesson && ch.lesson.title) || (ch && ch.title) || "综合";
  }
  function bumpBucket(map, id, name, correct, extra) {
    if (!map[id]) map[id] = emptyBucket(id, name, extra);
    map[id].answered++;
    if (correct) map[id].right++;
    else map[id].wrong++;
  }
  function recordDailyAnswer(q, chId, correct) {
    pruneDailyLogs();
    const day = localDateKey();
    if (!S.dailyLogs[day]) S.dailyLogs[day] = emptyDayLog();
    const log = S.dailyLogs[day];
    const ch = chByIdSafe(chId) || (QMAP[q.id] && QMAP[q.id].ch) || { id: chId, title: chId, lesson: null };
    const typeId = q.type || "number";
    const topic = topicOf(q, ch);
    log.answered++;
    if (correct) log.right++;
    else log.wrong++;
    bumpBucket(log.units, ch.id, ch.title, correct);
    bumpBucket(log.types, typeId, TYPE_NAMES[typeId] || typeId, correct);
    bumpBucket(log.topics, ch.id + "::" + topic, topic, correct, { chId: ch.id });
    log.items.push({ qid: q.id, chId: ch.id, type: typeId, topic: topic, correct: !!correct, at: Date.now() });
    if (log.items.length > 240) log.items = log.items.slice(-240);
  }
  function chByIdSafe(id) { return C.find((c) => c.id === id) || null; }
  function todayLog() {
    pruneDailyLogs();
    const day = localDateKey();
    return S.dailyLogs[day] || emptyDayLog();
  }
  function todayAnsweredCount() {
    return todayLog().answered || 0;
  }
  function pctOf(bucket) {
    if (!bucket || !bucket.answered) return 0;
    return Math.round((bucket.right / bucket.answered) * 100);
  }
  function rankBuckets(map) {
    return Object.keys(map || {}).map((k) => map[k]).filter((b) => b && b.answered > 0);
  }
  function sameStats(a, b) {
    return a && b && a.answered === b.answered && a.right === b.right && a.wrong === b.wrong;
  }
  function pickRanked(pool, pred, skipNames) {
    const picked = [];
    const seen = Object.assign({}, skipNames || {});
    pool.filter(pred).forEach((b) => {
      if (picked.length >= 3 || seen[b.name]) return;
      if (picked.some((p) => sameStats(p, b))) return;
      seen[b.name] = true;
      picked.push(b);
    });
    return picked;
  }
  function pickStrengths(log) {
    const units = rankBuckets(log.units);
    const types = rankBuckets(log.types);
    const topics = rankBuckets(log.topics);
    const pool = units.concat(types).concat(topics)
      .sort((a, b) => pctOf(b) - pctOf(a) || b.answered - a.answered || b.right - a.right);
    return pickRanked(pool, (b) => b.answered >= 1 && pctOf(b) >= 80);
  }
  function pickWeaknesses(log, skipNames) {
    const units = rankBuckets(log.units);
    const topics = rankBuckets(log.topics);
    const types = rankBuckets(log.types);
    const pool = units.concat(types).concat(topics)
      .sort((a, b) => b.wrong - a.wrong || pctOf(a) - pctOf(b) || b.answered - a.answered);
    return pickRanked(pool, (b) => b.wrong > 0, skipNames);
  }
  function praiseLine(b) {
    const p = pctOf(b);
    if (p === 100) return "「" + b.name + "」今天 " + b.answered + " 题全对，正确率 100%，掌握得很扎实！";
    return "「" + b.name + "」今天答对 " + b.right + "/" + b.answered + " 题，正确率 " + p + "%，表现很突出！";
  }
  function weakLine(b) {
    return "「" + b.name + "」今天错了 " + b.wrong + " 题，正确率 " + pctOf(b) + "%（答对 " + b.right + "/" + b.answered + "）。";
  }
  function uniqueTips(buckets) {
    const tips = [];
    const seen = {};
    (buckets || []).forEach((b) => {
      const t = tipForBucket(b);
      if (!t || seen[t]) return;
      seen[t] = true;
      tips.push(t);
    });
    return tips;
  }
  function tipForBucket(b) {
    if (b && TOPIC_TIPS[b.name]) return TOPIC_TIPS[b.name];
    if (b && UNIT_TIPS[b.id]) return UNIT_TIPS[b.id];
    if (b && b.chId && UNIT_TIPS[b.chId]) return UNIT_TIPS[b.chId];
    if (b && b.id === "choice") return "选择题先把每个选项读完，排除明显不对的，再核对题目条件。";
    if (b && b.id === "fraction") return "分数题先看是不是平均分，再写出分子和分母；能约分的要约成最简。";
    if (b && b.id === "number") return "填空计算题先列竖式或分步算，做完把得数代回题目检查一遍。";
    return "把错题再做一遍：先看解析，再合上答案自己算，最后对照单位和运算顺序。";
  }
  function nextChallengeChapter() {
    const unfinished = C.find((ch) => ch.questions.some((q) => !S.mastered[q.id]));
    return unfinished || C[0] || null;
  }
  function buildFeedbackModel() {
    const log = todayLog();
    const answered = log.answered || 0;
    const right = log.right || 0;
    const wrong = log.wrong || 0;
    const rate = answered ? Math.round((right / answered) * 100) : 0;
    const strengths = answered ? pickStrengths(log) : [];
    const strengthNames = {};
    strengths.forEach((b) => { strengthNames[b.name] = true; });
    const weaknesses = answered ? pickWeaknesses(log, strengthNames) : [];
    const perfect = answered > 0 && wrong === 0;
    return { log, answered, right, wrong, rate, strengths, weaknesses, perfect, date: localDateKey() };
  }

  pruneDailyLogs();
  save();

  // ---------- 图形 SVG 渲染 ----------
  const SVG = (inner, w = 360, h = 150) => '<svg class="fig" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + inner + '</svg>';

  // ===== 练习卷补充图形（2026-12-19） =====
  function wsFigures(name) {
    const S3 = 'stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"';
    const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="#d32f2f"/>';
    const txt = (x, y, t, size, color, anchor) => '<text x="' + x + '" y="' + y + '" font-size="' + (size || 14) + '" text-anchor="' + (anchor || 'middle') + '"' + (color ? ' fill="' + color + '"' : '') + '>' + t + '</text>';
    const rmark = (x, y, dx, dy, s) => { // 直角符号：顶点 (x,y)，沿两条边方向 (dx,dy)（±1）
      s = s || 13;
      return '<path d="M' + (x + dx * s) + ' ' + y + ' L' + (x + dx * s) + ' ' + (y + dy * s) + ' L' + x + ' ' + (y + dy * s) + '" fill="none" stroke="#d32f2f" stroke-width="2"/>';
    };
    const arcMark = (cx, cy, r, a0, a1, color) => { // 角度弧线，角度以度为单位，数学坐标（逆时针为正，屏幕 y 向下）
      const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy - r * Math.sin(a * Math.PI / 180)];
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 0 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="' + (color || '#fb8c00') + '" stroke-width="2"/>';
    };
    const compass = (x, y, open) => // 简易圆规图标，针尖在 (x,y)
      '<g stroke="#546e7a" stroke-width="3" stroke-linecap="round"><line x1="' + x + '" y1="' + y + '" x2="' + (x + open * 0.45) + '" y2="' + (y - 34) + '"/><line x1="' + (x + open) + '" y1="' + (y - 4) + '" x2="' + (x + open * 0.45) + '" y2="' + (y - 34) + '"/></g>' +
      '<circle cx="' + (x + open * 0.45) + '" cy="' + (y - 36) + '" r="3.5" fill="#546e7a"/>';
    switch (name) {
      case "draw_right":
        return SVG('<line x1="40" y1="120" x2="320" y2="120" ' + S3 + '/>' + dot(170, 120) +
          '<line x1="170" y1="120" x2="170" y2="30" stroke="#1565c0" stroke-width="3" stroke-dasharray="7 5"/>' +
          rmark(170, 120, 1, -1, 16) +
          txt(170, 142, "顶点", 14, "#d32f2f") + txt(300, 142, "给定的边", 14, "#333") +
          txt(215, 50, "要画的另一条边", 14, "#1565c0", "start"), 360, 155);
      case "draw_acute_obtuse": {
        const y = 115;
        let p = '<line x1="25" y1="' + y + '" x2="165" y2="' + y + '" ' + S3 + '/>' + dot(60, y) +
          '<line x1="60" y1="' + y + '" x2="125" y2="40" stroke="#2e7d32" stroke-width="3" stroke-linecap="round"/>' + arcMark(60, y, 28, 0, 49, "#2e7d32") +
          txt(95, 145, "锐角（比直角小）", 14, "#2e7d32");
        p += '<line x1="195" y1="' + y + '" x2="345" y2="' + y + '" ' + S3 + '/>' + dot(290, y) +
          '<line x1="290" y1="' + y + '" x2="222" y2="45" stroke="#e65100" stroke-width="3" stroke-linecap="round"/>' + arcMark(290, y, 28, 0, 134, "#e65100") +
          txt(270, 145, "钝角（比直角大）", 14, "#e65100");
        return SVG(p, 360, 155);
      }
      case "setsquare": {
        let p = '<polygon points="30,125 190,125 190,33" fill="#fff3e0" fill-opacity="0.9" stroke="#ef6c00" stroke-width="3"/>' +
          '<polygon points="62,112 158,112 158,57" fill="#fff" stroke="#ffb74d" stroke-width="2"/>' +
          rmark(190, 125, -1, -1, 12) +
          txt(52, 118, "30°", 13, "#e65100") + txt(172, 66, "60°", 13, "#e65100") +
          txt(110, 148, "三角尺 ①", 14);
        p += '<polygon points="225,125 335,125 225,15" fill="#e3f2fd" fill-opacity="0.9" stroke="#1565c0" stroke-width="3"/>' +
          '<polygon points="240,112 306,112 240,46" fill="#fff" stroke="#90caf9" stroke-width="2"/>' +
          rmark(225, 125, 1, -1, 12) +
          txt(300, 118, "45°", 13, "#1565c0") + txt(243, 40, "45°", 13, "#1565c0") +
          txt(280, 148, "三角尺 ②", 14);
        return SVG(p, 360, 158);
      }
      case "tri_right_count":
        return SVG('<polygon points="70,125 290,125 290,30" fill="#e3f2fd" stroke="#1565c0" stroke-width="3" stroke-linejoin="round"/>' +
          rmark(290, 125, -1, -1, 15) +
          arcMark(70, 125, 30, 0, 23, "#fb8c00") +
          txt(180, 150, "图1", 15, "#333"), 360, 160);
      case "curve_shape": {
        // 顶边水平、左边两条斜边形成尖角、底边水平、右侧一条竖直线段，外面再包一条向外凸的曲线
        const pts = "110,30 250,30 250,140 110,140 40,85";
        return SVG('<polygon points="' + pts + '" fill="#fff8e1" stroke="#5d4037" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M250 30 Q335 85 250 140" fill="none" stroke="#8e24aa" stroke-width="3" stroke-dasharray="8 5"/>' +
          txt(292, 90, "曲线", 14, "#8e24aa") +
          '<g fill="#d32f2f"><circle cx="110" cy="30" r="4"/><circle cx="250" cy="30" r="4"/><circle cx="250" cy="140" r="4"/><circle cx="110" cy="140" r="4"/><circle cx="40" cy="85" r="4"/></g>' +
          txt(180, 165, "图2", 15), 360, 175);
      }
      case "rect_diag":
        return SVG('<rect x="70" y="28" width="220" height="110" fill="#e8f5e9" stroke="#2e7d32" stroke-width="3"/>' +
          '<line x1="70" y1="28" x2="290" y2="138" stroke="#e65100" stroke-width="3"/>' +
          rmark(290, 28, -1, 1, 13) + rmark(70, 138, 1, -1, 13) +
          '<g fill="#d32f2f"><circle cx="70" cy="28" r="4"/><circle cx="290" cy="138" r="4"/></g>' +
          txt(180, 162, "图3", 15), 360, 172);
      case "compass_vh": {
        // 水平 AB 长 160，垂直 CD 长 110（AB > CD），摆成倒 T 形
        let p = '<line x1="100" y1="40" x2="260" y2="40" ' + S3 + '/>' +
          '<line x1="180" y1="40" x2="180" y2="150" ' + S3 + '/>' +
          '<g fill="#d32f2f"><circle cx="100" cy="40" r="4"/><circle cx="260" cy="40" r="4"/><circle cx="180" cy="40" r="4"/><circle cx="180" cy="150" r="4"/></g>' +
          txt(90, 34, "A", 15) + txt(272, 34, "B", 15) + txt(196, 58, "C", 15) + txt(196, 156, "D", 15);
        p += compass(292, 150, 26);
        return SVG(p, 360, 168);
      }
      case "compass_par": {
        let p = '<line x1="80" y1="50" x2="250" y2="50" ' + S3 + '/>' +
          '<line x1="80" y1="115" x2="250" y2="115" ' + S3 + '/>' +
          '<g fill="#d32f2f"><circle cx="80" cy="50" r="4"/><circle cx="250" cy="50" r="4"/><circle cx="80" cy="115" r="4"/><circle cx="250" cy="115" r="4"/></g>' +
          txt(64, 55, "A", 15) + txt(266, 55, "B", 15) + txt(64, 120, "C", 15) + txt(266, 120, "D", 15) +
          compass(300, 140, 26);
        return SVG(p, 360, 150);
      }
      case "compass_double": {
        let p = '<line x1="40" y1="38" x2="120" y2="38" ' + S3 + '/>' +
          '<g fill="#d32f2f"><circle cx="40" cy="38" r="4"/><circle cx="120" cy="38" r="4"/></g>' +
          txt(40, 26, "A", 15) + txt(120, 26, "B", 15) + txt(150, 43, "（已知线段）", 13, "#555", "start");
        // 直线 l
        p += '<line x1="25" y1="135" x2="335" y2="135" ' + S3 + '/>' + txt(338, 128, "l", 15, "#333", "start");
        const C = 70, M = 150, D = 230;
        // 截取弧线
        p += '<path d="M' + C + ' 135 A80 80 0 0 1 ' + M + ' 135" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="5 4"/>' +
          '<path d="M' + M + ' 135 A80 80 0 0 1 ' + D + ' 135" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="5 4"/>';
        p += '<line x1="' + C + '" y1="135" x2="' + D + '" y2="135" stroke="#e65100" stroke-width="5" stroke-linecap="round" opacity="0.55"/>';
        p += '<g fill="#d32f2f"><circle cx="' + C + '" cy="135" r="4.5"/><circle cx="' + M + '" cy="135" r="4"/><circle cx="' + D + '" cy="135" r="4.5"/></g>' +
          txt(C, 158, "C", 15) + txt(D, 158, "D", 15) +
          txt((C + M) / 2, 84, "第 1 次", 13, "#1565c0") + txt((M + D) / 2, 84, "第 2 次", 13, "#1565c0");
        return SVG(p, 360, 170);
      }
      case "paper_fold": {
        let p = '';
        const lab = (x, t) => txt(x, 150, t, 13);
        // ① 不规则纸片
        p += '<path d="M15 45 Q30 18 62 28 Q95 20 100 50 Q108 85 80 100 Q50 118 25 95 Q5 72 15 45 Z" fill="#ffe0b2" stroke="#8d6e63" stroke-width="2.5"/>' + lab(58, "① 不规则纸片");
        // ② 上下对折出直边（上边为折痕）
        p += '<path d="M130 40 L215 40 L212 102 Q170 112 132 100 Z" fill="#ffe0b2" stroke="#8d6e63" stroke-width="2.5"/>' +
          '<line x1="130" y1="40" x2="215" y2="40" stroke="#d32f2f" stroke-width="3"/>' + txt(172, 32, "折痕（直边）", 12, "#d32f2f") + lab(172, "② 先对折一次");
        // ③ 再沿折痕对折，出现直角
        p += '<path d="M240 40 L300 40 L300 105 L243 105 Z" fill="#ffe0b2" stroke="#8d6e63" stroke-width="2.5"/>' +
          '<line x1="240" y1="40" x2="240" y2="105" stroke="#d32f2f" stroke-width="3"/>' +
          '<line x1="240" y1="40" x2="300" y2="40" stroke="#d32f2f" stroke-width="3"/>' +
          rmark(240, 40, 1, 1, 12) + lab(270, "③ 再对折出直角");
        // ④ 与红领巾最大的角比较：红领巾三角形，顶点在下
        p += '<polygon points="322,35 392,35 357,118" fill="#ef5350" stroke="#b71c1c" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<path d="M357 118 L357 70" stroke="#1565c0" stroke-width="2" stroke-dasharray="4 3"/>' +
          arcMark(357, 118, 22, 53, 90, "#1565c0") +
          txt(357, 22, "红领巾", 12, "#b71c1c") + lab(357, "④ 比一比");
        return SVG(p, 410, 160);
      }
    }
    return null;
  }


  // ===== 广东作业本真题补充图形 =====
  function gdFigures(name) {
    const T = (x, y, t, size, color, anchor, weight) => '<text x="' + x + '" y="' + y + '" font-size="' + (size || 13) + '" text-anchor="' + (anchor || 'middle') + '"' + (color ? ' fill="' + color + '"' : '') + (weight ? ' font-weight="' + weight + '"' : '') + '>' + t + '</text>';
    const dot = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="' + (c || '#d32f2f') + '"/>';
    const rmark = (x, y, dx, dy, s) => { s = s || 11; return '<path d="M' + (x + dx * s) + ' ' + y + ' L' + (x + dx * s) + ' ' + (y + dy * s) + ' L' + x + ' ' + (y + dy * s) + '" fill="none" stroke="#d32f2f" stroke-width="2"/>'; };
    const arc = (cx, cy, r, a0, a1, color) => {
      const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy - r * Math.sin(a * Math.PI / 180)];
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 0 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="' + (color || '#fb8c00') + '" stroke-width="2"/>';
    };
    switch (name) {
      case "gd_route": {
        // 路线一（上）：皮皮家→影视城 350m→文化宫 450m→图书馆 140m；路线二（下）：经邮局、商场 共 1000m
        let p = '';
        const nodes = [[40, 55, "皮皮家"], [130, 55, "影视城"], [240, 55, "文化宫"], [330, 55, "图书馆"]];
        p += '<polyline points="40,55 130,55 240,55 330,55" fill="none" stroke="#2e7d32" stroke-width="4"/>';
        p += T(85, 42, "350 米", 12, "#2e7d32") + T(185, 42, "450 米", 12, "#2e7d32") + T(285, 42, "140 米", 12, "#2e7d32");
        nodes.forEach(([x, y, t]) => { p += dot(x, y, "#2e7d32") + T(x, 74, t, 12); });
        p += T(185, 20, "路线一", 13, "#2e7d32", "middle", "bold");
        p += '<polyline points="40,125 120,150 250,150 330,125" fill="none" stroke="#ef6c00" stroke-width="4"/>';
        p += dot(40, 125, "#ef6c00") + dot(120, 150, "#ef6c00") + dot(250, 150, "#ef6c00") + dot(330, 125, "#ef6c00");
        p += T(40, 116, "皮皮家", 12) + T(120, 168, "邮局", 12) + T(250, 168, "商场", 12) + T(330, 116, "图书馆", 12);
        p += T(185, 142, "共 1000 米", 12, "#ef6c00") + T(185, 100, "路线二", 13, "#ef6c00", "middle", "bold");
        return SVG(p, 370, 176);
      }
      case "gd_broken_ruler": {
        // 断尺：左端缺损，从 1 cm 刻度开始，到 8 cm；物体从 1 cm 量到 6 cm 3 mm
        const x0 = 40, per = 36; // 1 cm = 36 px, 刻度从 1 开始
        const X = (cm) => x0 + (cm - 1) * per;
        let p = '<path d="M' + (x0 - 14) + ' 40 L' + (X(8) + 14) + ' 40 L' + (X(8) + 14) + ' 95 L' + (x0 - 14) + ' 95 L' + (x0 - 6) + ' 80 L' + (x0 - 16) + ' 66 L' + (x0 - 8) + ' 52 Z" fill="#fff3c4" stroke="#8d6e63" stroke-width="2"/>';
        for (let mm = 10; mm <= 80; mm++) {
          const x = x0 + (mm - 10) * per / 10;
          const h = mm % 10 === 0 ? 20 : (mm % 5 === 0 ? 14 : 9);
          p += '<line x1="' + x.toFixed(1) + '" y1="40" x2="' + x.toFixed(1) + '" y2="' + (40 + h) + '" stroke="#5d4037" stroke-width="' + (mm % 10 === 0 ? 1.6 : 1) + '"/>';
          if (mm % 10 === 0) p += T(x, 76, String(mm / 10), 12, "#5d4037");
        }
        p += T(X(8) + 8, 90, "cm", 11, "#5d4037", "end");
        // 被测物体：从 1cm 到 6cm3mm
        const xa = X(1), xb = x0 + (63 - 10) * per / 10;
        p += '<rect x="' + xa + '" y="14" width="' + (xb - xa).toFixed(1) + '" height="18" rx="3" fill="#90caf9" stroke="#1565c0" stroke-width="2"/>';
        p += '<g stroke="#d32f2f" stroke-dasharray="4 3"><line x1="' + xa + '" y1="32" x2="' + xa + '" y2="42"/><line x1="' + xb.toFixed(1) + '" y1="32" x2="' + xb.toFixed(1) + '" y2="42"/></g>';
        p += T((xa + xb) / 2, 10, "", 12);
        p += T(180, 112, "物体左端对着 1 cm，右端对着 6 cm 3 mm", 12, "#333");
        return SVG(p, 340, 122);
      }
      case "gd_broken_ruler2": {
        // 断尺涂色：从 2 cm 开始，涂 36 毫米 = 3 厘米 6 毫米，涂到 5 cm 6 mm
        const x0 = 40, per = 36;
        const X = (mm) => x0 + (mm - 20) * per / 10;
        let p = '<path d="M' + (x0 - 14) + ' 50 L' + (X(80) + 14) + ' 50 L' + (X(80) + 14) + ' 105 L' + (x0 - 14) + ' 105 L' + (x0 - 6) + ' 90 L' + (x0 - 16) + ' 76 L' + (x0 - 8) + ' 62 Z" fill="#fff3c4" stroke="#8d6e63" stroke-width="2"/>';
        p += '<rect x="' + X(20) + '" y="50" width="' + (X(56) - X(20)).toFixed(1) + '" height="55" fill="#ef9a9a" opacity="0.75"/>';
        for (let mm = 20; mm <= 80; mm++) {
          const x = X(mm);
          const h = mm % 10 === 0 ? 20 : (mm % 5 === 0 ? 14 : 9);
          p += '<line x1="' + x.toFixed(1) + '" y1="50" x2="' + x.toFixed(1) + '" y2="' + (50 + h) + '" stroke="#5d4037" stroke-width="' + (mm % 10 === 0 ? 1.6 : 1) + '"/>';
          if (mm % 10 === 0) p += T(x, 86, String(mm / 10), 12, "#5d4037");
        }
        p += T(X(80) + 8, 100, "cm", 11, "#5d4037", "end");
        p += '<path d="M' + X(20) + ' 40 L' + X(20) + ' 30 L' + X(56).toFixed(1) + ' 30 L' + X(56).toFixed(1) + ' 40" fill="none" stroke="#c62828" stroke-width="2"/>';
        p += T((X(20) + X(56)) / 2, 24, "涂色部分", 12, "#c62828");
        p += T(180, 122, "涂色从 2 cm 开始，到 5 cm 6 mm 结束", 12);
        return SVG(p, 320, 132);
      }
      case "gd_rain": {
        const rows = [["小雨", "降水量 ＜ 10 毫米"], ["中雨", "10 毫米 ≤ 降水量 ＜ 25 毫米"], ["大雨", "25 毫米 ≤ 降水量 ＜ 50 毫米"], ["暴雨", "降水量 ≥ 50 毫米"]];
        let p = '<rect x="40" y="10" width="300" height="28" fill="#90caf9" stroke="#1565c0" stroke-width="2"/>' + T(190, 30, "雨量等级（24 小时降水量）", 14, "#0d47a1", "middle", "bold");
        rows.forEach((r, i) => {
          const y = 38 + i * 28;
          p += '<rect x="40" y="' + y + '" width="90" height="28" fill="#e3f2fd" stroke="#1565c0" stroke-width="1.5"/><rect x="130" y="' + y + '" width="210" height="28" fill="#fff" stroke="#1565c0" stroke-width="1.5"/>';
          p += T(85, y + 19, r[0], 13) + T(235, y + 19, r[1], 13);
        });
        return SVG(p, 380, 156);
      }
      case "gd_sticks": {
        // 两根 3 米木条拼接成 5 米 8 分米
        let p = '<rect x="30" y="40" width="200" height="20" rx="3" fill="#d7a86e" stroke="#6d4c41" stroke-width="2"/>';
        p += '<rect x="190" y="64" width="200" height="20" rx="3" fill="#bcaaa4" stroke="#4e342e" stroke-width="2"/>';
        p += '<rect x="190" y="40" width="40" height="44" fill="#ff8a65" opacity="0.55"/>';
        p += T(120, 30, "3 米", 13) + T(300, 100, "3 米", 13);
        p += T(210, 118, "拼接重叠部分 = ?", 13, "#d84315");
        p += '<path d="M30 140 L390 140" stroke="#455a64" stroke-width="2"/><path d="M30 134 L30 146 M390 134 L390 146" stroke="#455a64" stroke-width="2"/>';
        p += T(210, 160, "拼接后总长 5 米 8 分米", 13);
        return SVG(p, 420, 170);
      }
      case "gd_water": {
        // 1 分米小棒，露出水面 6 厘米 5 毫米
        let p = '<rect x="20" y="70" width="320" height="100" fill="#bbdefb" stroke="#64b5f6" stroke-width="1.5"/>';
        p += '<path d="M20 70 Q60 64 100 70 T180 70 T260 70 T340 70" fill="none" stroke="#1e88e5" stroke-width="2"/>';
        p += '<rect x="170" y="15" width="20" height="140" fill="#ffe082" stroke="#f9a825" stroke-width="2"/>';
        p += '<path d="M150 15 L160 15 M150 70 L160 70 M150 15 L150 70" stroke="#d32f2f" stroke-width="2" fill="none"/>';
        p += T(146, 46, "露出 6 厘米 5 毫米", 12, "#d32f2f", "end");
        p += '<path d="M200 70 L210 70 M200 155 L210 155 M205 70 L205 155" stroke="#0d47a1" stroke-width="2"/>';
        p += T(216, 116, "水深 = ?", 13, "#0d47a1", "start");
        p += T(180, 186, "小棒全长 1 分米", 13);
        return SVG(p, 360, 196);
      }
      case "gd_fold": {
        // 绳子对折两次：4 段，每段 5 分米
        let p = '<rect x="30" y="22" width="300" height="10" rx="4" fill="#f48fb1" stroke="#ad1457" stroke-width="1.5"/>' + T(345, 32, "原长 = ?", 12, "#ad1457", "start");
        p += '<path d="M30 62 L180 62 Q194 62 194 72 Q194 82 180 82 L30 82" fill="none" stroke="#f06292" stroke-width="7" stroke-linecap="round"/>' + T(345, 76, "对折 1 次 → 2 段", 12, "#ad1457", "start");
        const ys = [108, 117, 126, 135];
        ys.forEach((y) => { p += '<line x1="30" y1="' + y + '" x2="105" y2="' + y + '" stroke="#ec407a" stroke-width="6" stroke-linecap="round"/>'; });
        p += '<path d="M105 108 Q113 112.5 105 117 M30 117 Q22 121.5 30 126 M105 126 Q113 130.5 105 135" fill="none" stroke="#ad1457" stroke-width="2"/>';
        p += '<path d="M30 146 L105 146" stroke="#ad1457" stroke-width="1.5"/><path d="M30 142 L30 150 M105 142 L105 150" stroke="#ad1457" stroke-width="1.5"/>';
        p += T(67, 162, "每段 5 分米", 12, "#ad1457") + T(345, 124, "对折 2 次 → 4 段", 12, "#ad1457", "start");
        return SVG(p, 440, 172);
      }
      case "gd_abc": {
        let p = '<line x1="30" y1="70" x2="340" y2="70" stroke="#333" stroke-width="3"/>';
        p += '<polygon points="340,64 354,70 340,76" fill="#333"/><polygon points="30,64 16,70 30,76" fill="#333"/>';
        p += dot(90, 70) + dot(185, 70) + dot(280, 70);
        p += T(90, 98, "A", 15, "#333", "middle", "bold") + T(185, 98, "B", 15, "#333", "middle", "bold") + T(280, 98, "C", 15, "#333", "middle", "bold");
        return SVG(p, 370, 110);
      }
      case "gd_abcd": {
        let p = '<line x1="30" y1="70" x2="340" y2="70" stroke="#333" stroke-width="3"/>';
        p += '<polygon points="340,64 354,70 340,76" fill="#333"/><polygon points="30,64 16,70 30,76" fill="#333"/>';
        [70, 145, 220, 295].forEach((x, i) => { p += dot(x, 70) + T(x, 98, "ABCD"[i], 15, "#333", "middle", "bold"); });
        return SVG(p, 370, 110);
      }
      case "gd_overlap": {
        // AC 与 BD 重叠，公共部分 BC；AB < CD
        let p = '<rect x="30" y="40" width="210" height="16" fill="#d7a86e" stroke="#6d4c41" stroke-width="2"/>';
        p += '<rect x="120" y="62" width="210" height="16" fill="#a1887f" stroke="#4e342e" stroke-width="2"/>';
        p += '<g font-size="14" text-anchor="middle" font-weight="bold"><text x="30" y="30">A</text><text x="120" y="30">B</text><text x="240" y="108">C</text><text x="330" y="108">D</text></g>';
        p += '<g stroke="#90a4ae" stroke-dasharray="3 3"><line x1="120" y1="32" x2="120" y2="62"/><line x1="240" y1="56" x2="240" y2="96"/></g>';
        p += T(75, 52, "AB", 12, "#fff", "middle", "bold") + T(285, 74, "CD", 12, "#fff", "middle", "bold");
        p += T(180, 128, "已知 AB ＜ CD，比较 AC 和 BD", 13);
        return SVG(p, 360, 138);
      }
      case "gd_cut_corner": {
        const rect = (x, y) => '<rect x="' + x + '" y="' + y + '" width="100" height="66" fill="#e8f5e9" stroke="#2e7d32" stroke-width="2.5"/>';
        let p = rect(15, 20) + '<line x1="15" y1="20" x2="115" y2="86" stroke="#d32f2f" stroke-width="2" stroke-dasharray="5 4"/>' + T(65, 108, "① 沿对角线剪", 12) + T(65, 124, "剩 3 个角", 12, "#d32f2f");
        p = p + rect(145, 20) + '<line x1="145" y1="20" x2="215" y2="86" stroke="#d32f2f" stroke-width="2" stroke-dasharray="5 4"/>' + T(195, 108, "② 顶点剪到对边", 12) + T(195, 124, "剩 4 个角", 12, "#d32f2f");
        p = p + rect(275, 20) + '<line x1="275" y1="46" x2="300" y2="20" stroke="#d32f2f" stroke-width="2" stroke-dasharray="5 4"/>' + T(325, 108, "③ 剪掉一个小角", 12) + T(325, 124, "剩 5 个角", 12, "#d32f2f");
        return SVG(p, 390, 134);
      }
      case "gd_tangram": {
        // 七巧板正方形：两个大三角、一个中三角、两个小三角、一个正方形、一个平行四边形
        const s = 140, x = 110, y = 12;
        let p = '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#fff" stroke="#333" stroke-width="2.5"/>';
        p += '<g stroke="#333" stroke-width="2" fill="none">';
        p += '<line x1="' + x + '" y1="' + y + '" x2="' + (x + s) + '" y2="' + (y + s) + '"/>'; // 对角线
        p += '<line x1="' + (x + s / 2) + '" y1="' + y + '" x2="' + (x + s) + '" y2="' + (y + s / 2) + '"/>';
        p += '<line x1="' + (x + s / 2) + '" y1="' + (y + s / 2) + '" x2="' + (x + s / 4) + '" y2="' + (y + s * 3 / 4) + '"/>';
        p += '<line x1="' + (x + s / 2) + '" y1="' + (y + s) + '" x2="' + (x + s * 3 / 4) + '" y2="' + (y + s * 3 / 4) + '"/>';
        p += '<line x1="' + x + '" y1="' + (y + s) + '" x2="' + (x + s / 2) + '" y2="' + (y + s / 2) + '"/>';
        p += '</g>';
        // 标注正方形与平行四边形
        p += '<polygon points="' + (x + s / 2) + ',' + (y + s / 2) + ' ' + (x + s * 3 / 4) + ',' + (y + s / 4) + ' ' + (x + s) + ',' + (y + s / 2) + ' ' + (x + s * 3 / 4) + ',' + (y + s * 3 / 4) + '" fill="#90caf9" opacity="0.6"/>';
        p += '<polygon points="' + (x + s / 2) + ',' + (y + s) + ' ' + (x + s * 3 / 4) + ',' + (y + s * 3 / 4) + ' ' + (x + s) + ',' + (y + s) + ' ' + (x + s * 3 / 4) + ',' + (y + s * 5 / 4) + '" fill="#ffcc80" opacity="0"/>';
        p += T(x + s * 0.75, y + s / 2 + 5, "正方形", 12, "#0d47a1");
        return SVG(p, 360, 166);
      }
      case "gd_magnify": {
        let p = '<path d="M60 120 L170 120 L120 40" fill="none" stroke="#333" stroke-width="3" stroke-linejoin="round"/>' + arc(60 + 0, 120, 0, 0, 0);
        p += arc(60, 120, 30, 0, 58, "#fb8c00");
        p += '<circle cx="240" cy="80" r="48" fill="#e3f2fd" fill-opacity="0.6" stroke="#546e7a" stroke-width="4"/>';
        p += '<line x1="275" y1="115" x2="320" y2="150" stroke="#546e7a" stroke-width="8" stroke-linecap="round"/>';
        p += '<path d="M215 100 L262 100 L240 62" fill="none" stroke="#333" stroke-width="3" stroke-linejoin="round"/>';
        p += arc(215, 100, 16, 0, 60, "#fb8c00");
        p += T(115, 150, "原来的角", 13) + T(245, 165, "用放大镜看", 13);
        return SVG(p, 350, 175);
      }
      case "gd_seats": {
        // 8 排 × 16 座，中间 4 排 × 7 座已售
        let p = '';
        const cw = 17, ch = 15, x0 = 50, y0 = 22;
        for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) {
          const sold = r >= 2 && r < 6 && c >= 4 && c < 11;
          p += '<rect x="' + (x0 + c * cw) + '" y="' + (y0 + r * ch) + '" width="' + (cw - 3) + '" height="' + (ch - 3) + '" rx="2" fill="' + (sold ? "#ef9a9a" : "#c8e6c9") + '" stroke="' + (sold ? "#c62828" : "#2e7d32") + '" stroke-width="1"/>';
        }
        p += T(x0 - 8, y0 + 4 * ch, "8 排", 12, "#333", "end");
        p += T(x0 + 8 * cw, y0 + 8 * ch + 16, "每排 16 座", 12);
        p += '<rect x="60" y="' + (y0 + 8 * ch + 28) + '" width="12" height="12" fill="#ef9a9a" stroke="#c62828"/><text x="78" y="' + (y0 + 8 * ch + 39) + '" font-size="12">已售：中间 4 排，每排 7 座</text>';
        p += '<rect x="230" y="' + (y0 + 8 * ch + 28) + '" width="12" height="12" fill="#c8e6c9" stroke="#2e7d32"/><text x="248" y="' + (y0 + 8 * ch + 39) + '" font-size="12">未售</text>';
        return SVG(p, 360, y0 + 8 * ch + 50);
      }
      case "gd_id": {
        const id = "440106199204294017";
        let p = '';
        const cw = 19, x0 = 9;
        for (let i = 0; i < 18; i++) {
          const birth = i >= 6 && i < 14;
          p += '<rect x="' + (x0 + i * cw) + '" y="40" width="' + (cw - 2) + '" height="30" fill="' + (birth ? "#ffe082" : "#f5f5f5") + '" stroke="#90a4ae" stroke-width="1.2"/>';
          p += T(x0 + i * cw + (cw - 2) / 2, 61, id[i], 15, "#333", "middle", "bold");
          p += T(x0 + i * cw + (cw - 2) / 2, 84, String(i + 1), 9, "#90a4ae");
        }
        p += '<path d="M' + (x0 + 6 * cw) + ' 34 L' + (x0 + 6 * cw) + ' 28 L' + (x0 + 14 * cw - 2) + ' 28 L' + (x0 + 14 * cw - 2) + ' 34" fill="none" stroke="#f57f17" stroke-width="2"/>';
        p += T(x0 + 10 * cw - 1, 22, "第 7～14 位：出生日期", 13, "#f57f17", "middle", "bold");
        p += T(180, 104, "下面的小字是位数", 11, "#90a4ae");
        return SVG(p, 360, 112);
      }
    }
    return null;
  }

  // ===== 思维专项特训图形 =====
  function thinkFigures(name) {
    const T = (x, y, t, size, color, anchor, weight) => '<text x="' + x + '" y="' + y + '" font-size="' + (size || 13) + '" text-anchor="' + (anchor || 'middle') + '"' + (color ? ' fill="' + color + '"' : '') + (weight ? ' font-weight="' + weight + '"' : '') + '>' + t + '</text>';
    switch (name) {
      case "think_venn_art": {
        let p = '<rect x="16" y="10" width="328" height="172" rx="12" fill="#f7fbff" stroke="#90a4ae" stroke-width="2"/>';
        p += T(180, 30, "全班 50 人", 13, "#455a64", "middle", "bold");
        p += '<circle cx="142" cy="102" r="64" fill="#90caf9" fill-opacity="0.55" stroke="#1565c0" stroke-width="2.5"/>';
        p += '<circle cx="218" cy="102" r="64" fill="#ffcc80" fill-opacity="0.55" stroke="#ef6c00" stroke-width="2.5"/>';
        p += T(108, 98, "画画", 13, "#0d47a1", "middle", "bold") + T(108, 116, "28 人", 12, "#0d47a1");
        p += T(252, 98, "唱歌", 13, "#e65100", "middle", "bold") + T(252, 116, "26 人", 12, "#e65100");
        p += T(180, 98, "都参加", 11, "#6a1b9a", "middle", "bold") + T(180, 116, "12 人", 12, "#6a1b9a");
        p += T(180, 174, "重叠部分是两项都参加的同学", 11, "#607d8b");
        return SVG(p, 360, 192);
      }
      case "think_venn_ball": {
        let p = '<rect x="16" y="10" width="328" height="172" rx="12" fill="#f1f8e9" stroke="#90a4ae" stroke-width="2"/>';
        p += T(180, 30, "全班 45 人", 13, "#455a64", "middle", "bold");
        p += '<circle cx="142" cy="102" r="64" fill="#a5d6a7" fill-opacity="0.6" stroke="#2e7d32" stroke-width="2.5"/>';
        p += '<circle cx="218" cy="102" r="64" fill="#ffe082" fill-opacity="0.6" stroke="#f9a825" stroke-width="2.5"/>';
        p += T(108, 98, "篮球", 13, "#1b5e20", "middle", "bold") + T(108, 116, "28 人", 12, "#1b5e20");
        p += T(252, 98, "足球", 13, "#e65100", "middle", "bold") + T(252, 116, "22 人", 12, "#e65100");
        p += T(180, 98, "都喜欢", 11, "#6a1b9a", "middle", "bold") + T(180, 116, "12 人", 12, "#6a1b9a");
        p += T(180, 174, "圆圈外是两种球都不喜欢的同学", 11, "#607d8b");
        return SVG(p, 360, 192);
      }
      case "think_rev_eggs": {
        const box = (y, t, fill) => '<rect x="28" y="' + y + '" width="150" height="36" rx="8" fill="' + fill + '" stroke="#546e7a" stroke-width="2"/>' + T(103, y + 23, t, 13, "#263238", "middle", "bold");
        const down = (y, lab) => '<line x1="103" y1="' + y + '" x2="103" y2="' + (y + 18) + '" stroke="#5d4037" stroke-width="2.5"/><polygon points="103,' + (y + 26) + ' 98,' + (y + 16) + ' 108,' + (y + 16) + '" fill="#5d4037"/>' + T(196, y + 16, lab, 12, "#6d4c41", "start");
        let p = box(10, "原来 ? 个", "#fff8e1");
        p += down(46, "卖出一半多 4 个");
        p += box(74, "剩下 ? 个", "#e3f2fd");
        p += down(110, "卖出一半多 2 个");
        p += box(138, "还剩 36 个", "#c8e6c9");
        p += T(180, 196, "从最后剩下的 36 个往前看", 12, "#455a64");
        return SVG(p, 360, 210);
      }
      case "think_rev_grain": {
        const box = (y, t, fill) => '<rect x="28" y="' + y + '" width="150" height="36" rx="8" fill="' + fill + '" stroke="#546e7a" stroke-width="2"/>' + T(103, y + 23, t, 13, "#263238", "middle", "bold");
        const down = (y, lab) => '<line x1="103" y1="' + y + '" x2="103" y2="' + (y + 18) + '" stroke="#5d4037" stroke-width="2.5"/><polygon points="103,' + (y + 26) + ' 98,' + (y + 16) + ' 108,' + (y + 16) + '" fill="#5d4037"/>' + T(196, y + 16, lab, 12, "#6d4c41", "start");
        let p = box(10, "原来 ? 吨", "#fff8e1");
        p += down(46, "取出一半多 5 吨");
        p += box(74, "剩下 ? 吨", "#e3f2fd");
        p += down(110, "取出一半多 3 吨");
        p += box(138, "还剩 17 吨", "#c8e6c9");
        p += T(180, 196, "从最后剩下的数量往前看", 12, "#455a64");
        return SVG(p, 360, 210);
      }
      case "think_travel": {
        let p = '<line x1="28" y1="70" x2="332" y2="70" stroke="#90a4ae" stroke-width="4"/>';
        const nodes = [[36, "8:20 出发"], [118, "行驶 1 小时 20 分"], [210, "休息 30 分"], [312, "再行驶 1 小时 40 分"]];
        nodes.forEach(([x, t], i) => {
          p += '<circle cx="' + x + '" cy="70" r="8" fill="' + (i === 2 ? "#ffb74d" : "#42a5f5") + '" stroke="#1565c0" stroke-width="2"/>';
          p += T(x, i % 2 === 0 ? 48 : 102, t, 11, "#37474f");
        });
        p += T(180, 132, "中间休息 30 分钟，休息时汽车没有行驶", 12, "#455a64");
        return SVG(p, 360, 148);
      }
      case "think_snail": {
        let p = '<rect x="70" y="18" width="90" height="150" fill="#bbdefb" stroke="#1565c0" stroke-width="3"/>';
        p += '<rect x="70" y="18" width="90" height="18" fill="#90caf9"/>';
        p += T(115, 32, "井口", 11, "#0d47a1");
        p += '<ellipse cx="115" cy="148" rx="16" ry="10" fill="#ffe082" stroke="#f9a825" stroke-width="2"/>';
        p += T(115, 152, "蜗牛", 10, "#e65100");
        p += '<path d="M175 150 L175 40" stroke="#2e7d32" stroke-width="2.5"/>';
        p += '<polygon points="175,32 170,44 180,44" fill="#2e7d32"/>';
        p += T(198, 70, "白天爬 3 米", 12, "#2e7d32", "start");
        p += '<path d="M175 50 L175 78" stroke="#c62828" stroke-width="2.5"/>';
        p += '<polygon points="175,86 170,74 180,74" fill="#c62828"/>';
        p += T(198, 100, "夜里滑 2 米", 12, "#c62828", "start");
        p += T(115, 184, "井深 10 米", 13, "#0d47a1", "middle", "bold");
        p += T(250, 150, "到达井口后", 12, "#455a64", "start");
        p += T(250, 168, "不再下滑", 12, "#c62828", "start", "bold");
        return SVG(p, 360, 196);
      }
      case "think_snail8": {
        let p = '<rect x="70" y="18" width="90" height="150" fill="#bbdefb" stroke="#1565c0" stroke-width="3"/>';
        p += '<rect x="70" y="18" width="90" height="18" fill="#90caf9"/>';
        p += T(115, 32, "井口", 11, "#0d47a1");
        p += '<ellipse cx="115" cy="148" rx="16" ry="10" fill="#ffe082" stroke="#f9a825" stroke-width="2"/>';
        p += T(115, 152, "蜗牛", 10, "#e65100");
        p += '<path d="M175 150 L175 40" stroke="#2e7d32" stroke-width="2.5"/>';
        p += '<polygon points="175,32 170,44 180,44" fill="#2e7d32"/>';
        p += T(198, 70, "白天爬 4 米", 12, "#2e7d32", "start");
        p += '<path d="M175 50 L175 78" stroke="#c62828" stroke-width="2.5"/>';
        p += '<polygon points="175,86 170,74 180,74" fill="#c62828"/>';
        p += T(198, 100, "夜里滑 1 米", 12, "#c62828", "start");
        p += T(115, 184, "井深 8 米", 13, "#0d47a1", "middle", "bold");
        p += T(250, 150, "到达井口后", 12, "#455a64", "start");
        p += T(250, 168, "不再下滑", 12, "#c62828", "start", "bold");
        return SVG(p, 360, 196);
      }
      case "think_playground": {
        let p = '<rect x="70" y="28" width="220" height="110" fill="#c8e6c9" stroke="#2e7d32" stroke-width="3"/>';
        p += T(180, 22, "长 25 米", 13, "#1b5e20", "middle", "bold");
        p += T(48, 88, "宽", 13, "#1b5e20") + T(48, 106, "15 米", 13, "#1b5e20");
        p += T(180, 88, "操场", 16, "#2e7d32", "middle", "bold");
        p += T(180, 160, "长方形操场", 12, "#455a64");
        return SVG(p, 360, 174);
      }
      case "think_views": {
        let p = '<ellipse cx="90" cy="48" rx="34" ry="12" fill="#64b5f6" stroke="#1565c0" stroke-width="2.5"/>';
        p += '<rect x="56" y="48" width="68" height="70" fill="#42a5f5" stroke="#1565c0" stroke-width="2.5"/>';
        p += '<ellipse cx="90" cy="118" rx="34" ry="12" fill="#42a5f5" stroke="#1565c0" stroke-width="2.5"/>';
        p += T(90, 150, "立体图形", 12);
        p += '<circle cx="210" cy="70" r="28" fill="#fff" stroke="#1565c0" stroke-width="2.5"/>' + T(210, 118, "上面看", 12, "#1565c0");
        p += '<rect x="268" y="42" width="56" height="56" fill="#fff" stroke="#1565c0" stroke-width="2.5"/>' + T(296, 118, "侧面看", 12, "#1565c0");
        return SVG(p, 360, 164);
      }
    }
    return null;
  }

  // ===== 星际积木远征图形 =====
  function spaceFigures(name) {
    const T = (x, y, t, size, color, anchor, weight) => '<text x="' + x + '" y="' + y + '" font-size="' + (size || 13) + '" text-anchor="' + (anchor || 'middle') + '"' + (color ? ' fill="' + color + '"' : '') + (weight ? ' font-weight="' + weight + '"' : '') + '>' + t + '</text>';
    switch (name) {
      case "space_bus": {
        let p = '<rect x="8" y="8" width="344" height="150" rx="14" fill="#0d1b2a"/>';
        p += '<circle cx="40" cy="28" r="2" fill="#fff"/><circle cx="90" cy="22" r="1.5" fill="#fff"/><circle cx="300" cy="30" r="2" fill="#ffe082"/><circle cx="250" cy="18" r="1.4" fill="#fff"/>';
        p += T(180, 28, "太空穿梭车 · 限乘人数要看清", 12, "#ffe082", "middle", "bold");
        for (let i = 0; i < 3; i++) {
          const x = 28 + i * 108;
          p += '<rect x="' + x + '" y="48" width="92" height="70" rx="12" fill="#1565c0" stroke="#90caf9" stroke-width="2"/>';
          p += '<rect x="' + (x + 10) + '" y="58" width="72" height="28" rx="6" fill="#bbdefb"/>';
          p += '<circle cx="' + (x + 24) + '" cy="118" r="8" fill="#263238" stroke="#90caf9"/><circle cx="' + (x + 68) + '" cy="118" r="8" fill="#263238" stroke="#90caf9"/>';
          p += T(x + 46, 78, "穿梭车", 11, "#0d47a1");
        }
        p += T(180, 146, "每辆车都有限乘人数", 12, "#e3f2fd");
        return SVG(p, 360, 166);
      }
      case "space_shield": {
        const cards = [["3", "#ef5350"], ["4", "#42a5f5"], ["5", "#66bb6a"], ["7", "#ab47bc"]];
        let p = '<rect x="8" y="8" width="344" height="150" rx="14" fill="#1a237e"/>';
        p += T(180, 28, "护盾卡 · 能量值", 13, "#ffe082", "middle", "bold");
        cards.forEach((c, i) => {
          const x = 28 + i * 82;
          p += '<rect x="' + x + '" y="44" width="70" height="86" rx="10" fill="' + c[1] + '" stroke="#fff" stroke-width="2"/>';
          p += T(x + 35, 82, "护盾", 12, "#fff") + T(x + 35, 108, c[0], 22, "#fff", "middle", "bold");
        });
        p += T(180, 148, "从 4 张中选出 3 张", 12, "#e8eaf6");
        return SVG(p, 360, 166);
      }
      case "space_court": {
        let p = '<rect x="8" y="8" width="344" height="176" rx="14" fill="#102027"/>';
        p += T(180, 28, "太空球场 · 围栏一周 24 米", 13, "#80deea", "middle", "bold");
        const x0 = 78, y0 = 44, cw = 26, ch = 22;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
          p += '<rect x="' + (x0 + c * cw) + '" y="' + (y0 + r * ch) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" fill="#26a69a" fill-opacity="0.35" stroke="#80cbc4" stroke-width="1"/>';
        }
        p += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (8 * cw - 2) + '" height="' + (4 * ch - 2) + '" fill="none" stroke="#ffe082" stroke-width="3"/>';
        p += T(180, 150, "长 8 米", 12, "#ffe082");
        p += T(52, 92, "宽 ?", 12, "#ffe082");
        p += T(180, 172, "长方形球场的四边都要用围栏围住", 12, "#b2dfdb");
        return SVG(p, 360, 192);
      }
      case "space_court_cmp": {
        let p = '<rect x="8" y="8" width="344" height="176" rx="14" fill="#102027"/>';
        p += T(180, 28, "两个球场的周长都是 24 米", 13, "#80deea", "middle", "bold");
        p += '<rect x="36" y="62" width="128" height="64" fill="#26a69a" fill-opacity="0.35" stroke="#ffe082" stroke-width="3"/>';
        p += T(100, 54, "长 8 米", 12, "#ffe082") + T(100, 146, "宽 4 米", 12, "#ffe082");
        p += '<rect x="200" y="58" width="112" height="80" fill="#26a69a" fill-opacity="0.35" stroke="#80deea" stroke-width="3"/>';
        p += T(256, 50, "长 7 米", 12, "#80deea") + T(256, 158, "宽 5 米", 12, "#80deea");
        p += T(180, 176, "两个长方形球场", 12, "#b2dfdb");
        return SVG(p, 360, 192);
      }
      case "space_shop": {
        let p = '<rect x="8" y="8" width="344" height="150" rx="14" fill="#1b263b"/>';
        p += T(180, 28, "太空补给站", 13, "#ffe082", "middle", "bold");
        const items = [["太空餐", "12 元", "#ff8a65"], ["氧气瓶", "25 元", "#4fc3f7"], ["能量饮料", "8 元", "#aed581"]];
        items.forEach((it, i) => {
          const x = 28 + i * 110;
          p += '<rect x="' + x + '" y="46" width="96" height="78" rx="10" fill="#274060" stroke="#90caf9" stroke-width="2"/>';
          p += T(x + 48, 78, it[0], 13, "#fff", "middle", "bold") + T(x + 48, 104, it[1], 14, it[2], "middle", "bold");
        });
        p += T(180, 146, "三种补给的单价", 12, "#e3f2fd");
        return SVG(p, 360, 166);
      }
      case "space_energy": {
        let p = '<rect x="8" y="8" width="344" height="150" rx="14" fill="#0d1b2a"/>';
        p += T(180, 28, "飞船能量块", 13, "#ffe082", "middle", "bold");
        p += '<rect x="40" y="52" width="280" height="28" rx="8" fill="#263238" stroke="#90caf9" stroke-width="2"/>';
        p += '<rect x="40" y="52" width="280" height="28" rx="8" fill="#29b6f6" opacity="0.85"/>';
        p += T(180, 72, "出发时：原来 ? 块", 12, "#0d47a1", "middle", "bold");
        p += T(180, 104, "第一次跃迁：消耗一半多 3 块", 12, "#e3f2fd");
        p += T(180, 124, "第二次跃迁：消耗剩下的一半多 2 块", 12, "#e3f2fd");
        p += T(180, 146, "最后还剩 10 块", 12, "#80deea", "middle", "bold");
        return SVG(p, 360, 166);
      }
      case "space_energy2": {
        let p = '<rect x="8" y="8" width="344" height="150" rx="14" fill="#0d1b2a"/>';
        p += T(180, 28, "飞船能量块", 13, "#ffe082", "middle", "bold");
        p += '<rect x="40" y="52" width="280" height="28" rx="8" fill="#263238" stroke="#90caf9" stroke-width="2"/>';
        p += '<rect x="40" y="52" width="280" height="28" rx="8" fill="#29b6f6" opacity="0.85"/>';
        p += T(180, 72, "出发时：原来 ? 块", 12, "#0d47a1", "middle", "bold");
        p += T(180, 104, "第一次跃迁：消耗一半多 4 块", 12, "#e3f2fd");
        p += T(180, 124, "第二次跃迁：消耗剩下的一半多 1 块", 12, "#e3f2fd");
        p += T(180, 146, "最后还剩 15 块", 12, "#80deea", "middle", "bold");
        return SVG(p, 360, 166);
      }
    }
    return null;
  }

  function figure(name) {
    if (!name) return "";
    const wsFig = wsFigures(name);
    if (wsFig) return wsFig;
    const gdFig = gdFigures(name);
    if (gdFig) return gdFig;
    const thinkFig = thinkFigures(name);
    if (thinkFig) return thinkFig;
    const spaceFig = spaceFigures(name);
    if (spaceFig) return spaceFig;
    if (name.startsWith("circle:") || name.startsWith("square:") || name.startsWith("bar:") || name.startsWith("dots:")) {
      const [kind, parts, col] = name.split(":");
      const n = +parts, c = +col;
      if (kind === "circle") {
        let p = "";
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
          const x0 = 80 + 60 * Math.cos(a0), y0 = 75 + 60 * Math.sin(a0), x1 = 80 + 60 * Math.cos(a1), y1 = 75 + 60 * Math.sin(a1);
          p += '<path d="M80 75 L' + x0 + ' ' + y0 + ' A60 60 0 0 1 ' + x1 + ' ' + y1 + ' Z" fill="' + (i < c ? "#ffb74d" : "#fff") + '" stroke="#5d6d7e" stroke-width="2"/>';
        }
        return SVG(p, 160, 150);
      }
      if (kind === "bar") {
        let p = "";
        for (let i = 0; i < n; i++) p += '<rect x="' + (10 + i * 50) + '" y="45" width="50" height="40" fill="' + (i < c ? "#64b5f6" : "#fff") + '" stroke="#5d6d7e" stroke-width="2"/>';
        return SVG(p, 20 + n * 50, 120);
      }
      if (kind === "dots") {
        const groups = +col, per = n / groups;
        let p = "";
        const colors = ["#ff8a65", "#4db6ac", "#9575cd", "#f06292"];
        for (let i = 0; i < n; i++) {
          const g = Math.floor(i / per), k = i % per;
          const cols = Math.ceil(Math.sqrt(per));
          const x = 22 + g * 80 + (k % cols) * 22, y = 32 + Math.floor(k / cols) * 24;
          p += '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + colors[g % 4] + '" stroke="#455a64"/>';
          if (k === 0) p += '<rect x="' + (8 + g * 80) + '" y="16" width="' + (cols * 22 + 10) + '" height="' + (Math.ceil(per / cols) * 24 + 14) + '" rx="8" fill="none" stroke="#b0bec5" stroke-dasharray="4 3"/>';
        }
        return SVG(p, 20 + groups * 80, 110);
      }
    }
    switch (name) {
      case "tissue":
        return SVG('<rect x="60" y="38" width="200" height="70" rx="8" fill="#4fc3f7" stroke="#0277bd" stroke-width="3"/><ellipse cx="160" cy="68" rx="40" ry="10" fill="#fff"/><text x="160" y="132" text-anchor="middle" font-size="15">前面看：横放的长方形</text>' +
          '<polygon points="260,38 300,18 300,88 260,108" fill="#81d4fa" stroke="#0277bd" stroke-width="3"/><text x="300" y="132" text-anchor="middle" font-size="15">侧面</text>', 380, 146);
      case "cyl_box":
        return SVG('<rect x="55" y="45" width="70" height="70" fill="#ef5350" stroke="#b71c1c" stroke-width="2.5"/><polygon points="55,45 75,30 145,30 125,45" fill="#e57373" stroke="#b71c1c" stroke-width="2"/><polygon points="125,45 145,30 145,100 125,115" fill="#c62828" stroke="#b71c1c" stroke-width="2"/>' +
          '<ellipse cx="220" cy="45" rx="30" ry="11" fill="#64b5f6" stroke="#1565c0" stroke-width="2.5"/><rect x="190" y="45" width="60" height="65" fill="#42a5f5" stroke="#1565c0" stroke-width="2.5"/><ellipse cx="220" cy="110" rx="30" ry="11" fill="#42a5f5" stroke="#1565c0" stroke-width="2.5"/>' +
          '<text x="95" y="138" text-anchor="middle" font-size="14">左边：长方体</text><text x="220" y="138" text-anchor="middle" font-size="14">右边：圆柱</text>', 310, 148);
      case "views3":
        return SVG('<rect x="140" y="55" width="60" height="40" fill="#ef5350" stroke="#b71c1c" stroke-width="2"/><polygon points="200,55 225,40 225,80 200,95" fill="#e57373" stroke="#b71c1c" stroke-width="2"/>' +
          '<circle cx="170" cy="128" r="11" fill="#90caf9"/><text x="170" y="148" text-anchor="middle" font-size="13">前面</text>' +
          '<circle cx="270" cy="70" r="11" fill="#a5d6a7"/><text x="295" y="75" font-size="13">侧面</text>' +
          '<circle cx="170" cy="22" r="11" fill="#ffe082"/><text x="190" y="27" font-size="13">后面</text>', 340, 154);
      case "net":
        return SVG('<g fill="#b3e5fc" stroke="#0277bd" stroke-width="2"><rect x="110" y="45" width="45" height="45"/><rect x="155" y="45" width="45" height="45"/><rect x="200" y="45" width="45" height="45"/><rect x="245" y="45" width="45" height="45"/><rect x="155" y="0" width="45" height="45"/><rect x="155" y="90" width="45" height="45"/></g>', 390, 140);
      case "nets4": {
        const cell = (x, y) => '<rect x="' + x + '" y="' + y + '" width="24" height="24" fill="#c8e6c9" stroke="#2e7d32" stroke-width="2"/>';
        const lab = (x, t) => '<text x="' + x + '" y="136" text-anchor="middle" font-size="15">' + t + '</text>';
        let p = "";
        [[34, 30], [10, 54], [34, 54], [58, 54], [82, 54], [34, 78]].forEach(([x, y]) => p += cell(x, y)); p += lab(58, "①");
        [[124, 6], [148, 6], [148, 30], [172, 30], [172, 54], [196, 54]].forEach(([x, y]) => p += cell(x, y)); p += lab(172, "②");
        [[246, 30], [270, 30], [294, 30], [270, 54], [270, 78]].forEach(([x, y]) => p += cell(x, y)); p += lab(282, "③");
        [[346, 30], [370, 30], [394, 30], [346, 54], [370, 54], [394, 78]].forEach(([x, y]) => p += cell(x, y)); p += lab(382, "④");
        return SVG(p, 440, 146);
      }
      case "boxes4": {
        const big = (x, y) => '<rect x="' + x + '" y="' + y + '" width="76" height="28" fill="#ffcc80" stroke="#e65100" stroke-width="2"/>';
        const small = (x, y) => '<rect x="' + x + '" y="' + y + '" width="20" height="24" fill="#a5d6a7" stroke="#2e7d32" stroke-width="2"/>';
        let p = "";
        p += big(18, 58) + small(28, 34) + '<text x="56" y="110" text-anchor="middle">①</text>';
        p += big(122, 58) + small(200, 62) + '<text x="160" y="110" text-anchor="middle">②</text>';
        p += big(238, 58) + small(284, 34) + '<text x="276" y="110" text-anchor="middle">③</text>';
        p += big(352, 58) + '<rect x="430" y="64" width="24" height="20" fill="#a5d6a7" stroke="#2e7d32" stroke-width="2"/><text x="390" y="110" text-anchor="middle">④</text>';
        return SVG(p, 470, 122);
      }
      case "ruler": {
        let p = '<rect x="10" y="58" width="330" height="40" fill="#fff8e1" stroke="#8d6e63" stroke-width="2"/>';
        for (let mm = 0; mm <= 100; mm++) {
          const x = 20 + mm * 3.1;
          const h = mm % 10 === 0 ? 22 : mm % 5 === 0 ? 15 : 9;
          p += '<line x1="' + x + '" y1="58" x2="' + x + '" y2="' + (58 + h) + '" stroke="#5d4037"/>';
          if (mm % 10 === 0) p += '<text x="' + x + '" y="94" text-anchor="middle" font-size="11">' + mm / 10 + '</text>';
        }
        p += '<rect x="20" y="28" width="' + (32 * 3.1) + '" height="12" rx="6" fill="none" stroke="#90a4ae" stroke-width="4"/>';
        p += '<text x="300" y="114" font-size="12">厘米</text>';
        return SVG(p, 350, 122);
      }
      case "boards":
        return SVG('<rect x="20" y="48" width="190" height="24" fill="#d7a86e" stroke="#6d4c41" stroke-width="2"/><rect x="170" y="76" width="190" height="24" fill="#c69058" stroke="#6d4c41" stroke-width="2"/>' +
          '<rect x="170" y="48" width="40" height="52" fill="none" stroke="#d32f2f" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<text x="115" y="38" text-anchor="middle" font-size="14">8 分米</text><text x="265" y="122" text-anchor="middle" font-size="14">8 分米</text><text x="190" y="24" text-anchor="middle" font-size="14" fill="#d32f2f">重叠 15 厘米</text>', 380, 132);
      case "rings3":
        return SVG('<rect x="30" y="42" width="110" height="44" rx="22" fill="none" stroke="#78909c" stroke-width="10"/>' +
          '<rect x="122" y="42" width="110" height="44" rx="22" fill="none" stroke="#546e7a" stroke-width="10"/>' +
          '<rect x="214" y="42" width="110" height="44" rx="22" fill="none" stroke="#78909c" stroke-width="10"/>' +
          '<text x="85" y="112" text-anchor="middle" font-size="13">每环外长 4 厘米</text><text x="265" y="112" text-anchor="middle" font-size="13" fill="#d32f2f">环壁厚 5 毫米</text>', 360, 125);
      case "vertical":
        return SVG('<text x="120" y="38" text-anchor="end" font-size="26" font-family="monospace">2 4</text><text x="120" y="72" text-anchor="end" font-size="26" font-family="monospace">×　 9</text><line x1="40" y1="82" x2="125" y2="82" stroke="#333" stroke-width="2"/><text x="120" y="116" text-anchor="end" font-size="26" font-family="monospace">? ? ?</text>', 160, 130);
      case "isbnq":
        return SVG('<text x="190" y="55" text-anchor="middle" font-size="24" font-family="monospace">978-7-5640-0145-2</text>', 380, 86);
      case "isbn":
        return SVG('<text x="190" y="46" text-anchor="middle" font-size="24" font-family="monospace">978-7-5640-0145-2</text>' +
          '<g font-size="13" text-anchor="middle" fill="#1565c0"><text x="114" y="104">组区号</text><text x="164" y="104">出版者号</text><text x="230" y="104">出版序号</text><text x="292" y="104">校验码</text></g>' +
          '<g stroke="#1565c0"><line x1="114" y1="56" x2="114" y2="86"/><line x1="162" y1="56" x2="162" y2="86"/><line x1="230" y1="56" x2="230" y2="86"/><line x1="286" y1="56" x2="286" y2="86"/></g>', 380, 118);
      case "seg":
        return SVG('<line x1="60" y1="62" x2="300" y2="62" stroke="#333" stroke-width="3"/><circle cx="60" cy="62" r="5" fill="#d32f2f"/><circle cx="300" cy="62" r="5" fill="#d32f2f"/><text x="60" y="90" text-anchor="middle">A</text><text x="300" y="90" text-anchor="middle">B</text>', 360, 108);
      case "ray":
        return SVG('<line x1="60" y1="62" x2="300" y2="62" stroke="#333" stroke-width="3"/><polygon points="300,54 316,62 300,70" fill="#333"/><circle cx="60" cy="62" r="5" fill="#d32f2f"/><text x="60" y="90" text-anchor="middle">A</text>', 360, 108);
      case "line":
        return SVG('<line x1="50" y1="62" x2="310" y2="62" stroke="#333" stroke-width="3"/><polygon points="310,54 326,62 310,70" fill="#333"/><polygon points="50,54 34,62 50,70" fill="#333"/>', 360, 108);
      case "routes":
        return SVG('<circle cx="50" cy="76" r="8" fill="#42a5f5"/><text x="50" y="106" text-anchor="middle" font-size="13">小明家</text><circle cx="310" cy="76" r="8" fill="#ef5350"/><text x="310" y="106" text-anchor="middle" font-size="13">学校</text>' +
          '<line x1="50" y1="76" x2="310" y2="76" stroke="#2e7d32" stroke-width="3"/>' +
          '<path d="M50 76 L180 22 L310 76" fill="none" stroke="#fb8c00" stroke-width="3"/><text x="180" y="16" text-anchor="middle" font-size="13">邮局</text>' +
          '<path d="M50 76 Q180 144 310 76" fill="none" stroke="#8e24aa" stroke-width="3"/><text x="180" y="134" text-anchor="middle" font-size="13">商店</text>', 360, 144);
      case "overlap_bars":
        return SVG('<rect x="30" y="54" width="220" height="16" fill="#d7a86e" stroke="#6d4c41" stroke-width="2"/><rect x="110" y="38" width="220" height="16" fill="#a1887f" stroke="#4e342e" stroke-width="2"/>' +
          '<g font-size="14" text-anchor="middle" font-weight="bold"><text x="30" y="92">A</text><text x="110" y="92">B</text><text x="250" y="92">C</text><text x="330" y="92">D</text></g>' +
          '<g stroke="#90a4ae" stroke-dasharray="3 3"><line x1="30" y1="70" x2="30" y2="78"/><line x1="110" y1="54" x2="110" y2="78"/><line x1="250" y1="54" x2="250" y2="78"/><line x1="330" y1="54" x2="330" y2="78"/></g>', 360, 106);
      case "angles":
        return SVG('<g stroke="#333" stroke-width="3" fill="none"><path d="M20 105 L70 105 L95 60"/><path d="M140 105 L200 105 L200 45"/><path d="M250 105 L300 105 L350 75"/></g>' +
          '<rect x="186" y="91" width="14" height="14" fill="none" stroke="#d32f2f" stroke-width="2"/>' +
          '<text x="60" y="130" text-anchor="middle" font-size="14">比直角小</text><text x="180" y="130" text-anchor="middle" font-size="14">90°</text><text x="300" y="130" text-anchor="middle" font-size="14">比直角大</text>', 370, 140);
      case "dots": {
        const pts = [[60, 26], [150, 36], [50, 114], [160, 110]];
        let p = "";
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) p += '<line x1="' + pts[i][0] + '" y1="' + pts[i][1] + '" x2="' + pts[j][0] + '" y2="' + pts[j][1] + '" stroke="#90caf9" stroke-width="2"/>';
        pts.forEach(([x, y]) => p += '<circle cx="' + x + '" cy="' + y + '" r="6" fill="#1565c0"/>');
        return SVG(p, 220, 140);
      }
      case "halfcheck":
        return SVG('<rect x="20" y="34" width="120" height="68" fill="#fff" stroke="#455a64" stroke-width="2"/><rect x="20" y="34" width="60" height="68" fill="#ffcc80"/><line x1="80" y1="34" x2="80" y2="102" stroke="#455a64" stroke-width="2"/>' +
          '<rect x="195" y="34" width="120" height="68" fill="#fff" stroke="#455a64" stroke-width="2"/><rect x="195" y="34" width="35" height="68" fill="#ffcc80"/><line x1="230" y1="34" x2="230" y2="102" stroke="#455a64" stroke-width="2"/>' +
          '<text x="80" y="124" text-anchor="middle" font-size="13">左图</text><text x="255" y="124" text-anchor="middle" font-size="13">右图</text>', 335, 134);
      case "concentric_half":
        return SVG('<circle cx="80" cy="75" r="56" fill="#fff" stroke="#455a64" stroke-width="2"/>' +
          '<path d="M80 75 L80 19 A56 56 0 0 0 24 75 Z" fill="#a5d6a7"/><path d="M80 75 L80 131 A56 56 0 0 0 136 75 Z" fill="#a5d6a7"/>' +
          '<circle cx="80" cy="75" r="30" fill="#fff" stroke="#455a64" stroke-width="2"/>' +
          '<path d="M80 75 L80 45 A30 30 0 0 1 110 75 Z" fill="#a5d6a7"/><path d="M80 75 L80 105 A30 30 0 0 1 50 75 Z" fill="#a5d6a7"/>' +
          '<line x1="24" y1="75" x2="136" y2="75" stroke="#455a64" stroke-width="1.5"/><line x1="80" y1="19" x2="80" y2="131" stroke="#455a64" stroke-width="1.5"/>', 160, 150);
      case "sq_quarter":
        return SVG('<rect x="30" y="15" width="110" height="110" fill="#fff" stroke="#455a64" stroke-width="2"/>' +
          '<polygon points="30,70 85,15 85,70" fill="#a5d6a7"/><polygon points="85,125 140,70 140,125" fill="#a5d6a7"/>' +
          '<line x1="85" y1="15" x2="85" y2="125" stroke="#78909c" stroke-dasharray="4 3"/><line x1="30" y1="70" x2="140" y2="70" stroke="#78909c" stroke-dasharray="4 3"/>', 170, 140);
      case "triangle":
        return SVG('<polygon points="40,115 290,115 290,25" fill="#e3f2fd" stroke="#1565c0" stroke-width="3"/><rect x="276" y="101" width="14" height="14" fill="none" stroke="#d32f2f" stroke-width="2"/>', 330, 134);
      case "trapezoid":
        return SVG('<polygon points="50,30 180,30 290,115 50,115" fill="#e8f5e9" stroke="#2e7d32" stroke-width="3"/>' +
          '<rect x="50" y="30" width="14" height="14" fill="none" stroke="#d32f2f" stroke-width="2"/><rect x="50" y="101" width="14" height="14" fill="none" stroke="#d32f2f" stroke-width="2"/>', 340, 136);
      case "school_route":
        return SVG('<line x1="30" y1="68" x2="340" y2="68" stroke="#66bb6a" stroke-width="5"/>' +
          '<circle cx="30" cy="68" r="7" fill="#1e88e5"/><circle cx="170" cy="68" r="7" fill="#fb8c00"/><circle cx="220" cy="68" r="7" fill="#ab47bc"/><circle cx="340" cy="68" r="7" fill="#e53935"/>' +
          '<g font-size="13" text-anchor="middle"><text x="35" y="96">李老师家</text><text x="170" y="96">书店</text><text x="220" y="96">超市</text><text x="335" y="96">学校</text></g>' +
          '<text x="185" y="34" text-anchor="middle" font-size="12" fill="#455a64">家→学校 4 千米 ｜ 家→超市 2500 米 ｜ 书店→学校 2 千米</text>', 370, 114);
      case "route":
        return SVG('<rect x="20" y="45" width="70" height="42" rx="6" fill="#b3e5fc" stroke="#0277bd"/><text x="55" y="71" text-anchor="middle" font-size="14">家</text>' +
          '<rect x="270" y="45" width="70" height="42" rx="6" fill="#c8e6c9" stroke="#2e7d32"/><text x="305" y="71" text-anchor="middle" font-size="14">学校</text>' +
          '<line x1="90" y1="66" x2="270" y2="66" stroke="#555" stroke-width="3"/><text x="180" y="54" text-anchor="middle" font-size="14">4 千米</text><text x="180" y="110" text-anchor="middle" font-size="13">每分钟骑 220 米，骑 20 分钟</text>', 360, 126);
      case "clothes:2:3": case "clothes:3:2": {
        const [, a, b] = name.split(":").map(Number);
        let p = "";
        const tops = ["#ffd54f", "#f48fb1", "#90caf9"], bots = ["#81c784", "#7986cb", "#ce93d8"];
        for (let i = 0; i < a; i++) p += '<path d="M' + (25 + i * 68) + ' 20 l14 -8 h18 l14 8 l11 11 l-11 9 l-4 -4 v32 h-28 v-32 l-4 4 l-11 -9 z" fill="' + tops[i] + '" stroke="#555"/>';
        for (let i = 0; i < b; i++) p += '<path d="M' + (260 + i * 58) + ' 20 h34 l6 56 h-17 l-6 -36 l-6 36 h-17 z" fill="' + bots[i] + '" stroke="#555"/>';
        p += '<text x="95" y="110" text-anchor="middle" font-size="14">上衣 ' + a + ' 件</text><text x="330" y="110" text-anchor="middle" font-size="14">下装 ' + b + ' 件</text>';
        return SVG(p, 440, 120);
      }
    }
    return "";
  }

  function demo(kind) {
    switch (kind) {
      case "box": return figure("tissue") + figure("net");
      case "order": return '<div class="demo-steps"><div>没有括号：<b>先乘除，后加减</b></div><div>同级运算：<b>从左往右算</b></div><div>有小括号：<b>先算括号里面</b></div></div>';
      case "ruler": return figure("ruler") + '<div class="demo-steps"><div>1 厘米 = 10 毫米 ｜ 1 分米 = 10 厘米</div><div>1 米 = 10 分米 ｜ 1 千米 = 1000 米</div></div>';
      case "mass": return '<div class="demo-steps"><div>🥚 轻的用 <b>克</b> ｜ 🍉 较重用 <b>千克</b> ｜ 🐘 很重用 <b>吨</b></div><div>1 千克 = 1000 克 ｜ 1 吨 = 1000 千克</div><div>1 公斤 = 2 斤 ｜ 1 斤 = 500 克 = 10 两</div></div>';
      case "multiply": return figure("vertical") + '<div class="demo-steps"><div>从<b>个位</b>乘起，满几十向前一位进几</div><div>0 乘任何数都得 <b>0</b></div></div>';
      case "isbn": return figure("isbn");
      case "lines": return figure("seg") + figure("ray") + figure("line");
      case "fraction": return figure("circle:4:1") + '<div class="demo-steps"><div>平均分成 4 份，涂色 1 份，是 ' + frac(1, 4) + '</div></div>' + figure("bar:5:3");
      case "relation": return '<div class="demo-steps"><div>画线段图理清条件与问题</div><div><b>每份数 × 份数 = 总数</b></div></div>';
      case "gd": return figure("gd_rain") + '<div class="demo-steps"><div>先<b>统一单位</b>，再计算或比较</div><div>角的大小只与两边<b>张开的程度</b>有关</div></div>';
      case "combo": return figure("clothes:2:3") + '<div class="demo-steps"><div>分步搭配用乘法：2 × 3 = <b>6 种</b></div><div>分类任选其一用加法：2 + 3 = <b>5 种</b></div></div>';
      case "think": return figure("think_venn_art") + figure("think_rev_eggs") + figure("think_snail") + '<div class="demo-steps"><div>至少参加一项 = A + B − 都参加</div><div>只参加一项 = (A − 都参加) + (B − 都参加)</div><div>都不参加 = 总人数 − 至少参加一项</div><div>“先取一半再多取 n”倒推时：先 +n，再 ×2</div><div>路程 = 速度 × 实际行驶时间，休息时间不算</div><div>蜗牛爬到井口后，不再下滑</div></div>';
      case "space": return figure("space_bus") + figure("space_shield") + figure("space_court") + figure("space_energy") + '<div class="demo-steps"><div>队员乘车：有余数时要用进一法</div><div>护盾卡要同时满足张数和能量上限</div><div>围栏一周的长度就是球场周长</div><div>能量块被消耗后，从剩余数量倒推</div></div>';
    }
    return "";
  }

  // ---------- 顶部导航栏 ----------
  let arcadeTimer = null;
  function stopArcadeTimer() {
    if (arcadeTimer) { clearInterval(arcadeTimer); arcadeTimer = null; }
  }
  function stopExamTimer() {
    if (window.ExamUI && window.ExamUI.stopExamTimer) window.ExamUI.stopExamTimer();
  }

  function header() {
    const lv = getLevel(S.xp);
    return '<header class="top">' +
      '<div class="brand" data-go="menu">🧮 数学乐园</div>' +
      '<div class="top-stats">' +
        '<span class="pill lv">Lv.' + lv.cur.lv + ' ' + lv.cur.title.split(" ")[1] + '</span>' +
        '<span class="pill coins">⭐ ' + S.coins + '</span>' +
        '<button class="icon-btn" id="muteBtn" aria-label="音效开关">' + (S.muted ? "🔇" : "🔊") + '</button>' +
      '</div></header>';
  }

  function bindCommon() {
    app.querySelectorAll('[data-go="menu"]').forEach((b) => b.onclick = () => { SFX.click(); stopArcadeTimer(); stopExamTimer(); menu(); });
    const mb = document.getElementById("muteBtn");
    if (mb) mb.onclick = () => {
      S.muted = !S.muted;
      save();
      mb.textContent = S.muted ? "🔇" : "🔊";
      if (!S.muted) SFX.click();
    };
  }

  // ---------- 今日学习反馈弹窗 ----------
  function closeFeedbackModal() {
    const overlay = document.getElementById("feedbackModal");
    if (!overlay) return;
    overlay.classList.remove("show");
    setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 180);
  }
  function feedbackListHtml(items, kind) {
    if (!items.length) return "";
    return '<ul class="fb-list">' + items.map((b) => {
      const line = kind === "weak" ? weakLine(b) : praiseLine(b);
      return '<li>' + esc(line) + '</li>';
    }).join("") + '</ul>';
  }
  function showFeedbackModal(opts) {
    opts = opts || {};
    closeFeedbackModal();
    const old = document.getElementById("feedbackModal");
    if (old) old.remove();

    const fb = buildFeedbackModel();
    const mistakeCount = Object.keys(S.mistakes).length;
    let body = "";
    let actions = "";

    if (!fb.answered) {
      body =
        '<div class="fb-empty">' +
          mascotSvg("encourage", 72) +
          '<p>今天还没有答题记录。先挑一站闯关，认真做完一轮，就能看到专属的学习反馈啦！小萌龙等你来冒险～</p>' +
        '</div>';
      const first = C[0];
      actions =
        (first ? '<button class="primary" id="fbGoStart">去第 1 站开始练习</button>' : '') +
        '<button class="ghost" id="fbClose">先看看再说</button>';
    } else {
      body =
        '<section class="fb-block">' +
          '<h3>今日概况</h3>' +
          '<div class="fb-overview">' +
            '<div><b>' + fb.answered + '</b><span>今天做了</span></div>' +
            '<div><b>' + fb.rate + '%</b><span>总正确率</span></div>' +
            '<div><b>' + fb.right + '</b><span>答对</span></div>' +
            '<div><b>' + fb.wrong + '</b><span>答错</span></div>' +
          '</div>' +
          '<p class="fb-date">统计日期 ' + esc(fb.date) + ' · 记录保留最近 7 天</p>' +
        '</section>' +
        '<section class="fb-block fb-good">' +
          '<h3>🌟 优势在哪</h3>' +
          (fb.strengths.length
            ? feedbackListHtml(fb.strengths, "good")
            : '<p>今天还在热身，再多做几题，优势就会显现出来！</p>') +
        '</section>' +
        '<section class="fb-block fb-weak">' +
          '<h3>🔍 弱项在哪</h3>' +
          (fb.perfect
            ? '<p>今天零失误，全部答对！可以挑战新关卡，或去极速大挑战做一次综合测验。</p>'
            : (fb.weaknesses.length
              ? feedbackListHtml(fb.weaknesses, "weak")
              : '<p>今天没有明显弱项，继续保持细心审题就很好。</p>')) +
        '</section>' +
        '<section class="fb-block fb-boost">' +
          '<h3>💪 应该怎么加强</h3>' +
          (fb.perfect
            ? '<p>保持现在的节奏：每天闯 1～2 站，做完后把学一学要点再读一遍。想加难度可以去「总复习」或「极速大挑战」。</p>'
            : '<ul class="fb-list">' + uniqueTips(fb.weaknesses).map((t) => '<li>' + esc(t) + '</li>').join("") + '</ul>') +
        '</section>';

      const weakUnit = fb.weaknesses.find((b) => b.chId || (b.id && chByIdSafe(b.id)));
      const weakChId = weakUnit ? (weakUnit.chId || weakUnit.id) : null;
      const nextCh = nextChallengeChapter();
      if (fb.perfect) {
        actions =
          (nextCh ? '<button class="primary" id="fbGoNext" data-ch="' + nextCh.id + '">去挑战：' + esc(nextCh.title) + '</button>' : '') +
          '<button class="accent" id="fbGoArcade">去极速大挑战</button>' +
          '<button class="ghost" id="fbClose">继续练习</button>';
      } else {
        actions =
          (weakChId && chByIdSafe(weakChId)
            ? '<button class="primary" id="fbGoWeak" data-ch="' + esc(weakChId) + '">去薄弱单元巩固</button>'
            : '') +
          (mistakeCount > 0 ? '<button class="accent" id="fbGoMistakes">去错题本巩固</button>' : '') +
          '<button class="ghost" id="fbClose">继续练习</button>';
      }
    }

    const overlay = document.createElement("div");
    overlay.id = "feedbackModal";
    overlay.className = "fb-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "fbTitle");
    overlay.innerHTML =
      '<div class="fb-modal">' +
        '<div class="fb-head">' +
          '<div class="fb-title" id="fbTitle">📊 今日学习反馈</div>' +
          '<button class="icon-btn" id="fbCloseX" aria-label="关闭今日学习反馈">✕</button>' +
        '</div>' +
        '<div class="fb-body">' + body + '</div>' +
        '<div class="fb-actions">' + actions + '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));

    const close = () => { SFX.click(); closeFeedbackModal(); };
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    const x = document.getElementById("fbCloseX");
    if (x) x.onclick = close;
    const c = document.getElementById("fbClose");
    if (c) c.onclick = close;
    const start = document.getElementById("fbGoStart");
    if (start) start.onclick = () => { SFX.click(); closeFeedbackModal(); if (C[0]) lesson(C[0].id); };
    const weakBtn = document.getElementById("fbGoWeak");
    if (weakBtn) weakBtn.onclick = () => { SFX.click(); closeFeedbackModal(); lesson(weakBtn.dataset.ch); };
    const nextBtn = document.getElementById("fbGoNext");
    if (nextBtn) nextBtn.onclick = () => { SFX.click(); closeFeedbackModal(); lesson(nextBtn.dataset.ch); };
    const misBtn = document.getElementById("fbGoMistakes");
    if (misBtn) misBtn.onclick = () => { SFX.click(); closeFeedbackModal(); mistakesView("all"); };
    const arcBtn = document.getElementById("fbGoArcade");
    if (arcBtn) arcBtn.onclick = () => { SFX.click(); closeFeedbackModal(); startArcade(); };

  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.getElementById("feedbackModal")) closeFeedbackModal();
  });

  // ---------- 首页菜单 ----------
  function menu() {
    stopArcadeTimer();
    stopExamTimer();
    const lv = getLevel(S.xp);
    const totalQ = ALL_QS.length;
    const masteredQ = Object.keys(S.mastered).length;
    const mistakeCount = Object.keys(S.mistakes).length;
    const todayCount = todayAnsweredCount();
    const greet = mistakeCount > 0
      ? "嗨！我是小萌龙数数～ 有 " + mistakeCount + " 只错题怪躲在错题本里，快去消灭它们，或者挑一关继续冒险吧！"
      : "嗨！我是小萌龙数数～ 全书共 " + totalQ + " 道真题总题库，每次重做章节都会随机换新题哦！";

    const CHAPTER_GAMES = {
      fraction: { label: "🎮 玩一玩：分数披萨店", href: "./games/fraction/index.html" }
    };
    const cards = C.map((ch, idx) => {
      const s = chapterStats(ch);
      const pct = Math.round((s.mastered / s.total) * 100);
      const game = CHAPTER_GAMES[ch.id];
      const cardBtn = '<button class="card" data-ch="' + ch.id + '">' +
        '<div class="card-top"><span class="card-icon">' + ch.icon + '</span><span class="card-bank">题库 ' + s.total + ' 题</span></div>' +
        '<div class="card-no">第 ' + (idx + 1) + ' 站</div>' +
        '<div class="card-title">' + esc(ch.title) + '</div>' +
        '<div class="card-pages">' + esc(ch.pages) + '</div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="card-prog"><span>已掌握 ' + s.mastered + '/' + s.total + '</span><span class="stars">' + stars(s) + '</span></div>' +
        '</button>';
      if (!game) return cardBtn;
      return '<div class="card-slot">' + cardBtn +
        '<a class="card-game-btn" href="' + game.href + '">' + game.label + '</a>' +
        '</div>';
    }).join("");

    app.innerHTML = header() +
      '<main class="menu">' +
        '<section class="hero">' +
          '<div class="mascot-wrap">' + mascotSvg("idle", 76) + '</div>' +
          '<div class="hero-info">' +
            '<div class="hero-title">' + lv.cur.title + ' <span class="pill">掌握 ' + masteredQ + '/' + totalQ + ' 题</span></div>' +
            '<div class="speech">' + esc(greet) + '</div>' +
            '<div class="xp-row"><span>XP ' + S.xp + (lv.next ? ' / ' + lv.next.xp : ' (满级)') + '</span>' +
              '<span class="bar"><i style="width:' + lv.pct + '%"></i></span>' +
              '<span>最高连击 ' + S.bestCombo + '</span></div>' +
          '</div>' +
        '</section>' +
        '<button class="feedback-banner" id="goFeedback">' +
          '<span class="mode-ico">📊</span>' +
          '<div class="feedback-banner-text">' +
            '<div class="mode-name">今日学习反馈</div>' +
            '<div class="mode-sub">' + (todayCount > 0
              ? '今日已做 ' + todayCount + ' 题 · 查看优势、弱项和加强建议'
              : '今日还没做题 · 点这里看看鼓励，开始今天的闯关') + '</div>' +
          '</div>' +
          '<span class="feedback-count">' + todayCount + ' 题</span>' +
        '</button>' +
        '<section class="quick-modes">' +
          '<button class="mode-card mistakes" id="goMistakes">' +
            '<span class="mode-ico">👾</span>' +
            '<div><div class="mode-name">错题本 (' + mistakeCount + ')</div><div class="mode-sub">消灭错题怪，复习提分</div></div>' +
            (mistakeCount > 0 ? '<span class="badge-count">' + mistakeCount + '</span>' : '') +
          '</button>' +
          '<button class="mode-card arcade" id="goArcade">' +
            '<span class="mode-ico">⚡</span>' +
            '<div><div class="mode-name">极速大挑战</div><div class="mode-sub">60秒 · 3❤️ · 最高 ' + S.arcadeBest + ' 分</div></div>' +
          '</button>' +
          '<button class="mode-card shop" id="goShop">' +
            '<span class="mode-ico">🏆</span>' +
            '<div><div class="mode-name">勋章与装扮</div><div class="mode-sub">给小萌龙换新装备！</div></div>' +
          '</button>' +
        '</section>' +
        (window.ExamUI ? window.ExamUI.homeCardsHtml() : '') +
        '<div class="sec-head"><h2>🗺️ 章节冒险（每次重做随机刷新题目）</h2><span>共 ' + C.length + ' 站 · ' + totalQ + ' 题总题库</span></div>' +
        '<div class="grid">' + cards + '</div>' +
        '<div class="menu-foot"><button class="ghost" id="reset">重置全部进度</button></div>' +
      '</main>';

    app.querySelectorAll("[data-ch]").forEach((b) => b.onclick = () => { SFX.click(); lesson(b.dataset.ch); });
    document.getElementById("goFeedback").onclick = () => { SFX.click(); showFeedbackModal(); };
    document.getElementById("goMistakes").onclick = () => { SFX.click(); mistakesView("all"); };
    document.getElementById("goArcade").onclick = () => { SFX.click(); startArcade(); };
    document.getElementById("goShop").onclick = () => { SFX.click(); shopView(); };
    if (window.ExamUI) window.ExamUI.bindHome();
    document.getElementById("reset").onclick = () => {
      if (confirm("确定要清空所有学习记录、星星和错题本吗？")) {
        S = defaultState(); save(); menu();
      }
    };
    bindCommon();
  }

  function chById(id) { return C.find((c) => c.id === id); }
  function chIndex(id) { return C.findIndex((c) => c.id === id); }

  // ---------- 学一学 ----------
  function lesson(id) {
    const ch = chById(id);
    S.lessonSeen[id] = true; save();
    const rSize = roundSize(ch.questions.length);
    app.innerHTML = header() +
      '<main class="panel">' +
        '<div class="row">' +
          '<button class="ghost" data-go="menu">← 章节菜单</button>' +
          '<span class="tag">第 ' + (chIndex(id) + 1) + ' 站 · ' + esc(ch.title) + '</span>' +
          '<span class="tag blue">题库共 ' + ch.questions.length + ' 题 · 每轮随机 ' + rSize + ' 题</span>' +
          (id === "fraction" ? '<a class="chapter-game-btn" href="./games/fraction/index.html">🎮 玩一玩：分数披萨店</a>' : '') +
        '</div>' +
        '<h2>📖 学一学：' + esc(ch.lesson.title) + '</h2>' +
        '<div class="lesson-body">' +
          '<ul class="points">' + ch.lesson.points.map((p) => '<li>' + rich(p) + '</li>').join("") + '</ul>' +
          '<div class="demo">' + demo(ch.lesson.demo) + '</div>' +
        '</div>' +
        '<div class="actions">' +
          '<button class="primary" id="goPractice">🎲 开始本轮随机闯关（' + rSize + ' 题）→</button>' +
        '</div>' +
      '</main>';
    document.getElementById("goPractice").onclick = () => { SFX.click(); startChapterRound(id); };
    bindCommon();
    window.scrollTo(0, 0);
  }

  // ---------- 章节随机闯关（练一练） ----------
  let session = null;
  let justAnswered = false; // 仅在刚提交答案后的那次渲染播放答错抖动

  function startChapterRound(chId) {
    const ch = chById(chId);
    const qs = drawChapterRound(ch);
    session = {
      mode: "chapter",
      chId,
      qs,
      idx: 0,
      results: {}, // { [i]: { correct, userVal } }
      combo: 0,
      earnedCoins: 0,
      earnedXp: 0,
      reviewIdx: null // 「看上一题」回看中的题号；null 表示正在看当前题
    };
    renderPractice();
  }

  // ---------- 「看上一题」回看导航 ----------
  // 回看只读展示已作答题目的快照，不改变 session.idx、不计分、不写 localStorage。
  function prevAnsweredBefore(i) {
    for (let k = i - 1; k >= 0; k--) if (session.results[k]) return k;
    return -1;
  }
  function isReviewing() {
    return session && session.reviewIdx != null && session.reviewIdx !== session.idx && !!session.results[session.reviewIdx];
  }
  function nextReviewTarget(from) {
    // 返回回看中的“下一题”题号；等于 session.idx 表示回到当前题
    const live = session.idx;
    if (from < live) {
      for (let k = from + 1; k < live; k++) if (session.results[k]) return k;
      return live;
    }
    for (let k = from + 1; k < session.qs.length; k++) if (session.results[k]) return k;
    return live;
  }
  function reviewNavHtml(viewIdx, reviewing) {
    const prev = prevAnsweredBefore(viewIdx);
    let html = "";
    if (prev >= 0) html += '<button class="ghost nav-prev" id="prevQ">← 上一题</button>';
    if (reviewing) {
      const nt = nextReviewTarget(viewIdx);
      if (nt === session.idx) {
        html += '<button class="accent nav-back" id="reviewNext">回到当前题 →</button>';
      } else {
        html += '<button class="ghost nav-next" id="reviewNext">下一题 →</button>' +
          '<button class="accent nav-back" id="backCurrent">回到当前题 ↩</button>';
      }
    }
    return html;
  }
  function bindReviewNav(viewIdx) {
    const pb = document.getElementById("prevQ");
    if (pb) pb.onclick = () => {
      SFX.click();
      const p = prevAnsweredBefore(viewIdx);
      if (p >= 0) { session.reviewIdx = p; renderPractice(); }
    };
    const nb = document.getElementById("reviewNext");
    if (nb) nb.onclick = () => {
      SFX.click();
      const nt = nextReviewTarget(viewIdx);
      session.reviewIdx = nt === session.idx ? null : nt;
      renderPractice();
    };
    const bc = document.getElementById("backCurrent");
    if (bc) bc.onclick = () => { SFX.click(); session.reviewIdx = null; renderPractice(); };
  }

  function renderPractice(moodOverride, msgOverride) {
    const isMistake = session.mode === "mistakes";
    const reviewing = isReviewing();
    const viewIdx = reviewing ? session.reviewIdx : session.idx;
    const q = session.qs[viewIdx];
    const ch = isMistake ? QMAP[q.id].ch : chById(session.chId);
    const rec = session.results[viewIdx];
    const total = session.qs.length;
    const doneCount = Object.keys(session.results).length;
    const rightCount = Object.values(session.results).filter((r) => r.correct).length;
    const liveRec = session.results[session.idx];
    const pct = Math.round(((session.idx + (liveRec ? 1 : 0)) / total) * 100);

    let mood = moodOverride || "idle";
    let msg = msgOverride || (isMistake
      ? "一只错题怪挡路啦！答对就能彻底消灭它，加油！"
      : "认真审题哦，想好了再提交答案！");
    if (!moodOverride && reviewing) {
      mood = "idle";
      msg = "👀 正在回看第 " + (viewIdx + 1) + " 题（只看不改，不会重复计分）。看完点“回到当前题”继续闯关吧！";
    } else if (!moodOverride && rec) {
      mood = rec.correct ? (session.combo >= 2 ? "fire" : "happy") : "encourage";
      msg = rec.correct
        ? (isMistake ? "漂亮！你成功消灭了这只错题怪！🎉" : (session.combo >= 3 ? "太强啦！" + session.combo + " 连击，势不可挡！" : "答对啦！继续冲呀！"))
        : "没关系！看看解析记住它，下次一定拿下！";
    }

    const dots = session.qs.map((_, k) => {
      const r = session.results[k];
      const cls = "dot" + (k === viewIdx ? " cur" : "") + (reviewing && k === session.idx ? " live" : "") + (r ? (r.correct ? " ok" : " bad") : "");
      return '<button class="' + cls + '" data-q="' + k + '">' + (k + 1) + '</button>';
    }).join("");

    let inputHtml = "";
    if (q.type === "tf") {
      inputHtml = '<div class="tf-row">' +
        '<button class="tf-btn yes' + (rec && rec.userVal === true ? (rec.correct ? " right" : " wrong") : (rec && q.answer === true ? " right" : "")) + '" data-tf="1"' + (rec ? " disabled" : "") + '>✓ 对</button>' +
        '<button class="tf-btn no' + (rec && rec.userVal === false ? (rec.correct ? " right" : " wrong") : (rec && q.answer === false ? " right" : "")) + '" data-tf="0"' + (rec ? " disabled" : "") + '>✗ 错</button>' +
        '</div>';
    } else if (q.type === "choice") {
      inputHtml = '<div class="options">' + q.options.map((opt, idx) => {
        let cls = "opt";
        if (rec) {
          if (idx === q.answer) cls += " right";
          else if (rec.userVal === idx) cls += " wrong";
        }
        return '<button class="' + cls + '" data-opt="' + idx + '"' + (rec ? " disabled" : "") + '>' + rich(opt) + '</button>';
      }).join("") + '</div>';
    } else if (q.type === "fraction") {
      const vn = rec ? rec.userVal[0] : "", vd = rec ? rec.userVal[1] : "";
      inputHtml = '<div class="frac-input">' +
        '<input id="num" inputmode="numeric" aria-label="分子" placeholder="分子" value="' + esc(vn) + '"' + (rec ? " disabled" : "") + '>' +
        '<span class="line"></span>' +
        '<input id="den" inputmode="numeric" aria-label="分母" placeholder="分母" value="' + esc(vd) + '"' + (rec ? " disabled" : "") + '>' +
        '</div>' + (rec ? "" : '<button class="primary" id="submit">提交答案</button>');
    } else {
      const v = rec ? rec.userVal : "";
      inputHtml = '<div class="num-input">' +
        '<input id="num" inputmode="decimal" aria-label="答案" placeholder="填数字" value="' + esc(v) + '"' + (rec ? " disabled" : "") + '>' +
        (q.unit ? '<span class="unit">' + esc(q.unit) + '</span>' : "") +
        '</div>' + (rec ? "" : '<button class="primary" id="submit">提交答案</button>');
    }

    let fbHtml = "";
    if (rec) {
      const title = rec.correct
        ? (isMistake ? "🎉 漂亮！消灭了一只错题怪，已移出错题本！" : "✅ 答对啦！" + ((rec.combo != null ? rec.combo : session.combo) >= 2 ? "（" + (rec.combo != null ? rec.combo : session.combo) + " 连击！）" : ""))
        : (isMistake ? "👾 错题怪还没倒下！已保留在错题本中，再看看思路：" : "💡 差一点点！已自动收入错题本，看看思路：");
      fbHtml = '<div class="feedback ' + (rec.correct ? "good" : "oops") + '">' +
        '<div class="fb-title">' + title + '</div>' +
        '<div>正确答案：<b>' + formatAnswer(q) + '</b></div>' +
        '<div>' + rich(q.explain) + '</div>' +
        '</div>';
    }

    const topTag = isMistake
      ? '<span class="tag red">👾 消灭错题怪 · ' + esc(ch.title) + '</span>'
      : '<span class="tag">第 ' + (chIndex(ch.id) + 1) + ' 站 · ' + esc(ch.title) + '</span>' +
        '<span class="tag blue">题库共 ' + ch.questions.length + ' 题 · 本轮随机 ' + total + ' 题</span>';

    app.innerHTML = header() +
      '<main class="panel' + (rec && !rec.correct && !reviewing && viewIdx === session.idx && moodOverride === undefined && justAnswered ? ' wrong-shake' : '') + (reviewing ? ' reviewing' : '') + '">' +
        '<div class="row">' +
          '<button class="ghost" data-go="menu">← 章节菜单</button>' +
          (isMistake
            ? '<button class="ghost" id="backMistakes">👾 返回错题本</button>'
            : '<button class="ghost" id="relearn">📖 学一学</button><button class="ghost" id="refreshRound">🎲 换一组题</button>') +
          (ch.id === "fraction" ? '<a class="chapter-game-btn" href="./games/fraction/index.html">🎮 玩一玩：分数披萨店</a>' : '') +
        '</div>' +
        '<div class="row" style="margin-top:6px">' + topTag + (session.combo >= 2 ? '<span class="combo-badge">🔥 ' + session.combo + ' 连击</span>' : '') + '</div>' +
        '<div class="mini-companion">' +
          mascotSvg(mood, 54) +
          '<div class="speech" id="mascotMsg">' + rich(msg) + '</div>' +
        '</div>' +
        (isMistake ? '<div class="monster-banner">' + monsterSvg(42) + '<div><b>错题怪出没！</b>（历史错 ' + (rec && rec.wrongCount != null ? rec.wrongCount : (S.mistakes[q.id] ? S.mistakes[q.id].wrongCount : 1)) + ' 次）答对即可一键消灭！</div></div>' : '') +
        '<div class="track"><div class="track-fill" style="width:' + pct + '%"></div><span class="track-runner" style="left:' + Math.max(4, Math.min(96, pct)) + '%">🦖</span></div>' +
        (reviewing ? '<div class="review-banner">👀 回看模式 · 正在看第 <b>' + (viewIdx + 1) + '</b> 题的作答记录（只读，不计分）　当前进度：第 <b>' + (session.idx + 1) + '</b> 题</div>' : '') +
        '<div class="qbar"><span>第 <b>' + (viewIdx + 1) + '</b> / ' + total + ' 题' + (reviewing ? ' <span class="review-tag">回看</span>' : '') + '</span><span>本轮已答 ' + doneCount + '/' + total + '，答对 ' + rightCount + ' 题</span></div>' +
        '<div class="dots">' + dots + '</div>' +
        (q.src ? '<div class="q-src">来源：' + esc(q.src) + '</div>' : '') +
        '<div class="question">' + rich(q.q) + '</div>' +
        '<div class="figwrap">' + figure(q.fig) + '</div>' +
        '<div class="answer-area">' + inputHtml + '</div>' +
        fbHtml +
        '<div class="actions nav-actions">' +
          reviewNavHtml(viewIdx, reviewing) +
          (!reviewing && rec ? '<button class="primary" id="next">' + (session.idx + 1 < total ? '下一题 →' : '查看本轮战绩 →') + '</button>' : '') +
        '</div>' +
      '</main>';

    bindCommon();
    const relearn = document.getElementById("relearn");
    if (relearn) relearn.onclick = () => { SFX.click(); lesson(ch.id); };
    const refBtn = document.getElementById("refreshRound");
    if (refBtn) refBtn.onclick = () => { SFX.click(); startChapterRound(ch.id); };
    const bmBtn = document.getElementById("backMistakes");
    if (bmBtn) bmBtn.onclick = () => { SFX.click(); mistakesView("all"); };

    app.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
      SFX.click();
      const k = +b.dataset.q;
      if (k === session.idx) session.reviewIdx = null;
      else if (session.results[k]) session.reviewIdx = k; // 已作答的题：只读回看，不改变当前进度
      else { session.idx = k; session.reviewIdx = null; } // 未作答的题：跳过去作答（原有行为）
      renderPractice();
    });
    bindReviewNav(viewIdx);

    function handleAnswer(userVal, userText) {
      const ok = checkAnswer(q, userVal);
      session.reviewIdx = null;
      session.results[session.idx] = {
        correct: ok,
        userVal: Array.isArray(userVal) ? userVal.slice() : userVal,
        userText,
        combo: ok ? session.combo + 1 : 0,
        wrongCount: S.mistakes[q.id] ? S.mistakes[q.id].wrongCount + (ok ? 0 : 1) : 1
      };
      justAnswered = true;
      recordOutcome(q, ch.id, ok, userText, isMistake);
      if (ok) {
        session.combo++;
        if (session.combo > S.bestCombo) S.bestCombo = session.combo;
        const coinGain = (isMistake ? 15 : 10) + Math.min(session.combo - 1, 4) * 5;
        const xpGain = 12 + Math.min(session.combo - 1, 4) * 4;
        S.coins += coinGain;
        S.xp += xpGain;
        session.earnedCoins += coinGain;
        session.earnedXp += xpGain;
        save();
        SFX.correct(session.combo);
        if (isMistake) {
          SFX.fanfare();
          burstConfetti(28);
          showToast("⚔️ 消灭错题怪！+" + coinGain + "⭐");
        } else if (session.combo >= 3) {
          burstConfetti(22);
          showToast("🔥 " + session.combo + " 连击！+" + coinGain + "⭐");
        } else {
          showToast("+" + coinGain + " ⭐");
        }
      } else {
        session.combo = 0;
        SFX.wrong();
      }
      renderPractice();
      justAnswered = false;
    }

    if (!rec) {
      if (q.type === "tf") {
        app.querySelectorAll("[data-tf]").forEach((b) => b.onclick = () => {
          const val = b.dataset.tf === "1";
          handleAnswer(val, val ? "对" : "错");
        });
      } else if (q.type === "choice") {
        app.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
          const i = +b.dataset.opt;
          handleAnswer(i, q.options[i]);
        });
      } else {
        const submit = () => {
          if (q.type === "fraction") {
            const n = parseInt(document.getElementById("num").value.trim(), 10);
            const d = parseInt(document.getElementById("den").value.trim(), 10);
            if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return;
            handleAnswer([n, d], n + "/" + d);
          } else {
            const raw = document.getElementById("num").value.trim();
            if (raw === "") return;
            const v = Number(raw);
            if (!Number.isFinite(v)) return;
            handleAnswer(v, raw);
          }
        };
        document.getElementById("submit").onclick = submit;
        app.querySelectorAll("input").forEach((inp) => inp.onkeydown = (e) => { if (e.key === "Enter") submit(); });
      }
    } else {
      const nb = document.getElementById("next");
      if (nb) nb.onclick = () => {
        SFX.click();
        if (session.idx + 1 < total) { session.idx++; renderPractice(); }
        else renderResult();
      };
    }
    window.scrollTo(0, 0);
  }

  function renderResult() {
    const isMistake = session.mode === "mistakes";
    const total = session.qs.length;
    const right = Object.values(session.results).filter((r) => r.correct).length;
    const ratio = total ? right / total : 1;
    const stStr = ratio >= 0.9 ? "★★★" : ratio >= 0.65 ? "★★☆" : "★☆☆";
    const ch = isMistake ? null : chById(session.chId);
    const nextCh = ch ? C[chIndex(ch.id) + 1] : null;

    SFX.fanfare();
    if (ratio >= 0.7) burstConfetti(36);

    app.innerHTML = header() +
      '<main class="panel result">' +
        '<div style="display:flex;justify-content:center;margin-bottom:4px">' + mascotSvg("victory", 96) + '</div>' +
        '<div class="tag">' + (isMistake ? "👾 错题消灭战报" : "第 " + (chIndex(ch.id) + 1) + " 站 · " + esc(ch.title)) + '</div>' +
        '<h2>' + (isMistake ? "错题复习完成！" : "本轮随机闯关完成！") + '</h2>' +
        '<div class="big-stars">' + stStr + '</div>' +
        '<p style="font-size:18px">答对 <b>' + right + '</b> / ' + total + ' 题　获得 <b>+' + session.earnedCoins + ' ⭐</b>　经验 <b>+' + session.earnedXp + ' XP</b></p>' +
        (isMistake
          ? '<p>当前错题本还剩 <b>' + Object.keys(S.mistakes).length + '</b> 只错题怪。</p>'
          : '<p style="color:#546e7a">本章题库共有 <b>' + ch.questions.length + '</b> 题，点击下方“换一组题再练”会自动抽取新题！</p>') +
        '<div class="actions">' +
          '<button class="ghost" data-go="menu">返回章节菜单</button>' +
          (isMistake
            ? '<button class="accent" id="toMistakes">返回错题本</button>'
            : '<button class="accent" id="again">🎲 换一组题再练</button>' +
              (nextCh ? '<button class="primary" id="nextch">下一站：' + esc(nextCh.title) + ' →</button>' : '')) +
        '</div>' +
      '</main>';

    bindCommon();
    const again = document.getElementById("again");
    if (again) again.onclick = () => { SFX.click(); startChapterRound(ch.id); };
    const nextBtn = document.getElementById("nextch");
    if (nextBtn) nextBtn.onclick = () => { SFX.click(); lesson(nextCh.id); };
    const tm = document.getElementById("toMistakes");
    if (tm) tm.onclick = () => { SFX.click(); mistakesView("all"); };
    window.scrollTo(0, 0);
    showFeedbackModal({ auto: true });
  }

  // ---------- 错题本 · 消灭错题怪 ----------
  function mistakesView(filterCh = "all") {
    stopArcadeTimer();
    stopExamTimer();
    const listAll = Object.values(S.mistakes)
      .filter((m) => QMAP[m.id])
      .sort((a, b) => (b.wrongCount - a.wrongCount) || (b.lastAt - a.lastAt));

    const chCounts = {};
    listAll.forEach((m) => { chCounts[m.chId] = (chCounts[m.chId] || 0) + 1; });
    const filtered = filterCh === "all" ? listAll : listAll.filter((m) => m.chId === filterCh);

    const chips = '<button class="chip' + (filterCh === "all" ? " active" : "") + '" data-f="all">全部 (' + listAll.length + ')</button>' +
      C.filter((c) => chCounts[c.id]).map((c) =>
        '<button class="chip' + (filterCh === c.id ? " active" : "") + '" data-f="' + c.id + '">' + c.icon + ' ' + esc(c.title) + ' (' + chCounts[c.id] + ')</button>'
      ).join("");

    let body = "";
    if (listAll.length === 0) {
      body = '<div class="result" style="padding:24px 10px">' +
        mascotSvg("happy", 96) +
        '<h2>🎉 太棒了！错题本空空如也！</h2>' +
        '<p style="color:#546e7a">目前没有错题怪！去章节冒险或极速挑战继续赢取星星吧～</p>' +
        '<div class="actions"><button class="primary" data-go="menu">回首页去冒险</button></div>' +
        '</div>';
    } else {
      const cards = filtered.map((m) => {
        const { q, ch } = QMAP[m.id];
        return '<div class="monster-card" data-mid="' + m.id + '">' +
          '<div class="monster-top">' +
            '<div class="row">' + monsterSvg(32) + '<span class="tag">' + ch.icon + ' ' + esc(ch.title) + '</span><span class="tag red">错 ' + m.wrongCount + ' 次</span></div>' +
            '<div class="row"><button class="ghost" data-toggle="' + m.id + '">看解析</button><button class="ghost" data-del="' + m.id + '">移除</button></div>' +
          '</div>' +
          '<div class="monster-q">' + rich(q.q) + '</div>' +
          '<div class="monster-exp" id="exp-' + m.id + '" hidden><div><b>正确答案：</b>' + formatAnswer(q) + '</div><div><b>解析：</b>' + rich(q.explain) + '</div></div>' +
        '</div>';
      }).join("");

      body = '<div class="filter-chips">' + chips + '</div>' +
        '<div class="actions" style="justify-content:flex-start;margin:6px 0 12px">' +
          '<button class="accent" id="startReview">⚔️ 开始消灭错题怪（随机复习 ' + filtered.length + ' 题）</button>' +
        '</div>' +
        '<div class="monster-list">' + cards + '</div>';
    }

    app.innerHTML = header() +
      '<main class="panel">' +
        '<div class="row"><button class="ghost" data-go="menu">← 章节菜单</button><span class="tag red">👾 错题本 · 消灭错题怪</span></div>' +
        '<h2>错题本（共 ' + listAll.length + ' 道错题）</h2>' +
        body +
      '</main>';

    bindCommon();
    app.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => { SFX.click(); mistakesView(b.dataset.f); });
    app.querySelectorAll("[data-toggle]").forEach((b) => b.onclick = () => {
      const el = document.getElementById("exp-" + b.dataset.toggle);
      if (el) el.hidden = !el.hidden;
    });
    app.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      SFX.click();
      delete S.mistakes[b.dataset.del];
      save();
      mistakesView(filterCh);
    });
    const sr = document.getElementById("startReview");
    if (sr && filtered.length) sr.onclick = () => {
      SFX.click();
      const qs = shuffle(filtered).map((m) => prepareQuestion(QMAP[m.id].q));
      session = { mode: "mistakes", chId: null, qs, idx: 0, results: {}, combo: 0, earnedCoins: 0, earnedXp: 0, reviewIdx: null };
      renderPractice();
    };
    window.scrollTo(0, 0);
  }

  // ---------- ⚡ 极速大挑战（60秒 · 3❤️ · 全题库随机抽题） ----------
  let arcade = null;

  function startArcade() {
    stopArcadeTimer();
    stopExamTimer();
    arcade = {
      pool: shuffle(ALL_QS),
      ptr: 0,
      time: 60,
      hearts: 3,
      score: 0,
      combo: 0,
      right: 0,
      answered: 0,
      cur: null,
      locked: false
    };
    nextArcadeQ();
    arcadeTimer = setInterval(() => {
      if (!arcade) return stopArcadeTimer();
      arcade.time--;
      const el = document.getElementById("arcTime");
      if (el) {
        el.textContent = "⏱️ " + arcade.time + "s";
        if (arcade.time <= 10) el.classList.add("low");
      }
      if (arcade.time <= 0) finishArcade("时间到！");
    }, 1000);
  }

  function nextArcadeQ() {
    if (arcade.ptr >= arcade.pool.length) { arcade.pool = shuffle(ALL_QS); arcade.ptr = 0; }
    const item = arcade.pool[arcade.ptr++];
    arcade.cur = { q: prepareQuestion(item.q), ch: item.ch };
    arcade.locked = false;
    renderArcade();
  }

  function renderArcade(fb) {
    const { q, ch } = arcade.cur;
    const heartsStr = "❤️".repeat(arcade.hearts) + "🤍".repeat(Math.max(0, 3 - arcade.hearts));

    let inputHtml = "";
    if (q.type === "choice") {
      inputHtml = '<div class="options">' + q.options.map((opt, idx) =>
        '<button class="opt" data-opt="' + idx + '">' + rich(opt) + '</button>'
      ).join("") + '</div>';
    } else if (q.type === "fraction") {
      inputHtml = '<div class="frac-input">' +
        '<input id="num" inputmode="numeric" aria-label="分子" placeholder="分子">' +
        '<span class="line"></span>' +
        '<input id="den" inputmode="numeric" aria-label="分母" placeholder="分母">' +
        '</div><button class="primary" id="submit">提交</button>';
    } else {
      inputHtml = '<div class="num-input"><input id="num" inputmode="decimal" aria-label="答案" placeholder="填数字">' +
        (q.unit ? '<span class="unit">' + esc(q.unit) + '</span>' : '') +
        '</div><button class="primary" id="submit">提交</button>';
    }

    app.innerHTML = header() +
      '<main class="panel">' +
        '<div class="row"><button class="ghost" data-go="menu">← 退出挑战</button><span class="tag blue">⚡ 极速大挑战 · 全书 ' + ALL_QS.length + ' 题随机</span></div>' +
        '<div class="arcade-hud">' +
          '<span id="arcTime" class="arcade-timer' + (arcade.time <= 10 ? ' low' : '') + '">⏱️ ' + arcade.time + 's</span>' +
          '<span>' + heartsStr + '</span>' +
          '<span>🏆 ' + arcade.score + ' 分' + (arcade.combo >= 2 ? ' 🔥' + arcade.combo : '') + '</span>' +
        '</div>' +
        '<div class="tag">' + ch.icon + ' ' + esc(ch.title) + '</div>' +
        '<div class="question">' + rich(q.q) + '</div>' +
        '<div class="figwrap">' + figure(q.fig) + '</div>' +
        '<div class="answer-area">' + inputHtml + '</div>' +
        (fb ? '<div class="feedback ' + (fb.ok ? 'good' : 'oops') + '">' + fb.text + '</div>' : '') +
      '</main>';

    bindCommon();
    const answerArcade = (val, text) => {
      if (arcade.locked) return;
      arcade.locked = true;
      arcade.answered++;
      const ok = checkAnswer(q, val);
      recordOutcome(q, ch.id, ok, text, false);
      if (ok) {
        arcade.right++;
        arcade.combo++;
        if (arcade.combo > S.bestCombo) S.bestCombo = arcade.combo;
        const pts = 10 + Math.min(arcade.combo - 1, 5) * 5;
        arcade.score += pts;
        S.coins += 8;
        S.xp += 10;
        save();
        SFX.correct(arcade.combo);
        showToast("+" + pts + " 分！" + (arcade.combo >= 2 ? " 🔥" + arcade.combo + "连击" : ""));
        setTimeout(() => { if (arcade && arcade.time > 0 && arcade.hearts > 0) nextArcadeQ(); }, 450);
      } else {
        arcade.combo = 0;
        arcade.hearts--;
        SFX.wrong();
        if (arcade.hearts <= 0) {
          finishArcade("生命值耗尽！");
        } else {
          renderArcade({ ok: false, text: "正确答案：<b>" + formatAnswer(q) + "</b>（已收入错题本，继续冲！）" });
          setTimeout(() => { if (arcade && arcade.time > 0 && arcade.hearts > 0) nextArcadeQ(); }, 1100);
        }
      }
    };

    if (q.type === "choice") {
      app.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => answerArcade(+b.dataset.opt, q.options[+b.dataset.opt]));
    } else {
      const sub = () => {
        if (q.type === "fraction") {
          const n = parseInt(document.getElementById("num").value.trim(), 10);
          const d = parseInt(document.getElementById("den").value.trim(), 10);
          if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return;
          answerArcade([n, d], n + "/" + d);
        } else {
          const raw = document.getElementById("num").value.trim();
          if (raw === "") return;
          const v = Number(raw);
          if (!Number.isFinite(v)) return;
          answerArcade(v, raw);
        }
      };
      const sb = document.getElementById("submit");
      if (sb) sb.onclick = sub;
      app.querySelectorAll("input").forEach((inp) => inp.onkeydown = (e) => { if (e.key === "Enter") sub(); });
    }
  }

  function finishArcade(reason) {
    stopArcadeTimer();
    const isNewRecord = arcade.score > S.arcadeBest;
    if (isNewRecord) { S.arcadeBest = arcade.score; save(); }
    SFX.fanfare();
    if (arcade.score >= 30) burstConfetti(32);

    app.innerHTML = header() +
      '<main class="panel result">' +
        '<div style="display:flex;justify-content:center">' + mascotSvg("victory", 96) + '</div>' +
        '<div class="tag blue">⚡ 极速大挑战结束 · ' + esc(reason) + '</div>' +
        '<h2>最终得分：' + arcade.score + ' 分' + (isNewRecord ? ' 🎉 新纪录！' : '') + '</h2>' +
        '<p style="font-size:17px">答对 <b>' + arcade.right + '</b> / ' + arcade.answered + ' 题　历史最高 <b>' + S.arcadeBest + '</b> 分</p>' +
        '<div class="actions">' +
          '<button class="ghost" data-go="menu">返回首页</button>' +
          '<button class="primary" id="retryArc">⚡ 再来一局</button>' +
        '</div>' +
      '</main>';
    bindCommon();
    document.getElementById("retryArc").onclick = () => { SFX.click(); startArcade(); };
    showFeedbackModal({ auto: true });
  }

  // ---------- 🏆 勋章与萌宠装扮屋 ----------
  function shopView() {
    stopArcadeTimer();
    stopExamTimer();
    const items = ACCESSORIES.map((it) => {
      const owned = S.owned.includes(it.id);
      const eq = S.equipped === it.id;
      const btn = eq
        ? '<button class="ghost" disabled>已穿戴 ✓</button>'
        : owned
          ? '<button class="primary" style="padding:6px 14px;font-size:14px" data-eq="' + it.id + '">换上</button>'
          : '<button class="accent" style="padding:6px 14px;font-size:14px" data-buy="' + it.id + '">⭐ ' + it.price + ' 解锁</button>';
      return '<div class="shop-item' + (eq ? ' equipped' : '') + '">' +
        '<div class="shop-ico">' + it.icon + '</div>' +
        '<div style="font-weight:800">' + esc(it.name) + '</div>' +
        btn + '</div>';
    }).join("");

    const badges = BADGES.map((b) => {
      const got = b.check();
      return '<div class="badge-card' + (got ? ' got' : '') + '">' +
        '<div style="font-size:30px">' + b.icon + '</div>' +
        '<div style="font-weight:800;font-size:14px">' + esc(b.name) + '</div>' +
        '<div style="font-size:12px;color:#546e7a">' + esc(b.desc) + '</div>' +
        '<div style="font-size:11px;margin-top:4px;color:' + (got ? '#2e7d32' : '#90a4ae') + '">' + (got ? '已解锁 ✓' : '未解锁') + '</div>' +
        '</div>';
    }).join("");

    app.innerHTML = header() +
      '<main class="panel">' +
        '<div class="row"><button class="ghost" data-go="menu">← 章节菜单</button><span class="tag">🏆 勋章与萌宠装扮屋</span><span class="pill coins">当前星星 ⭐ ' + S.coins + '</span></div>' +
        '<div style="display:flex;align-items:center;gap:14px;margin:12px 0;background:#f1f8e9;padding:12px;border-radius:16px">' +
          mascotSvg("happy", 82) +
          '<div><div style="font-weight:800;font-size:17px">小萌龙「数数」的衣橱</div><div style="font-size:13px;color:#546e7a">答题和消灭错题怪都能赚 ⭐ 星星，用来解锁酷炫装扮吧！</div></div>' +
        '</div>' +
        '<h2>🎨 萌宠装扮</h2>' +
        '<div class="shop-grid">' + items + '</div>' +
        '<h2>🏅 成就勋章</h2>' +
        '<div class="badge-grid">' + badges + '</div>' +
      '</main>';

    bindCommon();
    app.querySelectorAll("[data-eq]").forEach((b) => b.onclick = () => {
      SFX.click(); S.equipped = b.dataset.eq; save(); shopView();
    });
    app.querySelectorAll("[data-buy]").forEach((b) => b.onclick = () => {
      const it = ACCESSORIES.find((x) => x.id === b.dataset.buy);
      if (!it) return;
      if (S.coins < it.price) { showToast("星星还不够哦，再闯一关吧！"); SFX.wrong(); return; }
      S.coins -= it.price;
      S.owned.push(it.id);
      S.equipped = it.id;
      save();
      SFX.coin();
      burstConfetti(20);
      showToast("🎉 解锁 " + it.name + "！");
      shopView();
    });
    window.scrollTo(0, 0);
  }

  // 供 Android 返回键调用的统一钩子：在首页返回 "menu"（退出），其他任意页面返回首页并返回 "went"
  window.__mathBack = () => {
    if (document.getElementById("feedbackModal")) {
      closeFeedbackModal();
      return "went";
    }
    if (document.querySelector("main.menu")) return "menu";
    stopArcadeTimer();
    stopExamTimer();
    menu();
    return "went";
  };

  window.MathLearnApp = {
    appEl: () => app,
    getState: () => S,
    save,
    header,
    bindCommon,
    menu,
    figure,
    rich,
    esc,
    prepareQuestion,
    checkAnswer,
    formatAnswer,
    recordOutcome,
    stopArcadeTimer,
    stopExamTimer,
    SFX,
    burstConfetti
  };

  menu();
})();
