// 综合测试 / 随堂小测：限时作答、答题卡、成绩报告
(function () {
  const BANK = window.EXAM_BANK;
  if (!BANK) return;

  const HISTORY_LIMIT = 50;
  let exam = null;
  let examTimer = null;
  let reportFilter = "all";
  let archiveFilter = "all";
  let archiveReviewId = null;
  let archiveReviewFilter = "all";

  function app() { return window.MathLearnApp; }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function formatClock(sec) {
    const s = Math.max(0, sec | 0);
    return pad2(Math.floor(s / 60)) + ":" + pad2(s % 60);
  }
  function formatUsed(ms) {
    const sec = Math.max(0, Math.round(ms / 1000));
    return Math.floor(sec / 60) + " 分 " + pad2(sec % 60) + " 秒";
  }
  function formatLocalDateTime(ts) {
    const d = new Date(ts);
    if (!ts || isNaN(d.getTime())) return "时间未知";
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function makeExamId() {
    return "ex_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }
  function gradeBadge(pct) {
    if (pct >= 90) return { stars: "★★★", label: "优秀" };
    if (pct >= 80) return { stars: "★★☆", label: "良好" };
    if (pct >= 60) return { stars: "★☆☆", label: "及格" };
    return { stars: "☆☆☆", label: "继续加油" };
  }
  function hasDetails(rec) {
    return !!(rec && Array.isArray(rec.details) && rec.details.length);
  }
  function historyRecords() {
    const A = app();
    const S = A.getState();
    if (!Array.isArray(S.examHistory)) S.examHistory = [];
    return S.examHistory.map((rec, idx) => normalizeHistoryRecord(rec, idx)).filter(Boolean);
  }
  function normalizeHistoryRecord(rec, idx) {
    if (!rec || typeof rec !== "object") return null;
    if (!rec.id) rec.id = "legacy_" + (rec.at || 0) + "_" + (idx || 0);
    if ((!rec.badge || !rec.badge.label) && typeof rec.pct === "number") rec.badge = gradeBadge(rec.pct);
    if (hasDetails(rec)) {
      if (typeof rec.totalCount !== "number") rec.totalCount = rec.details.length;
      if (typeof rec.wrongCount !== "number") rec.wrongCount = rec.details.filter((d) => !d.ok).length;
      if (typeof rec.unansweredCount !== "number") {
        rec.unansweredCount = rec.details.filter((d) => d.empty || d.userText === "未作答").length;
      }
    }
    return rec;
  }
  function findHistoryRecord(id) {
    return historyRecords().find((rec) => rec.id === id) || null;
  }
  function persistHistoryRecord(record) {
    const A = app();
    const S = A.getState();
    if (!Array.isArray(S.examHistory)) S.examHistory = [];
    S.examHistory.unshift(record);
    if (S.examHistory.length > HISTORY_LIMIT) S.examHistory = S.examHistory.slice(0, HISTORY_LIMIT);
    A.save();
  }
  function plainCorrect(q) {
    if (!q) return "";
    if (q.type === "tf") return q.answer ? "对" : "错";
    if (q.type === "choice") return String((q.options && q.options[q.answer]) || "");
    if (q.type === "fraction" && Array.isArray(q.answer)) return q.answer[0] + "/" + q.answer[1];
    return String(q.answer) + (q.unit ? " " + q.unit : "");
  }
  function snapshotDetail(item, i, parsed, ok, earned, uid) {
    const q = item.q || {};
    const snap = {
      i: i,
      sectionId: item.sectionId,
      sectionName: item.sectionName,
      points: item.points,
      earned: earned,
      ok: !!ok,
      empty: !!parsed.empty,
      userText: parsed.text,
      correctText: plainCorrect(q),
      qText: q.q || "",
      qType: q.type || "",
      unit: uid,
      unitName: BANK.UNIT_TITLE[uid] || (item.ch && item.ch.title) || uid,
      explain: q.explain || "",
      qId: q.id || "",
      chId: (item.ch && item.ch.id) || uid
    };
    if (q.type === "choice" && Array.isArray(q.options)) snap.options = q.options.slice();
    if (q.fig) snap.fig = q.fig;
    if (q.unit) snap.qUnit = q.unit;
    return snap;
  }
  function detailPrompt(d) {
    if (d.qText) return d.qText;
    if (d.q && d.q.q) return d.q.q;
    return "";
  }
  function detailType(d) {
    return d.qType || (d.q && d.q.type) || "";
  }
  function detailFig(d) {
    return d.fig || (d.q && d.q.fig) || "";
  }
  function detailExplain(d) {
    if (d.explain) return d.explain;
    if (d.q && d.q.explain) return d.q.explain;
    return "";
  }
  function detailCorrect(d) {
    if (d.correctText) return d.correctText;
    if (d.q) return plainCorrect(d.q);
    return "";
  }
  function isUnansweredDetail(d) {
    return !!(d && (d.empty || d.userText === "未作答"));
  }

  function stopExamTimer() {
    if (examTimer) { clearInterval(examTimer); examTimer = null; }
  }

  function remainingSeconds() {
    if (!exam) return 0;
    return Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000));
  }

  function startTimer() {
    stopExamTimer();
    examTimer = setInterval(() => {
      if (!exam || exam.submitted) return stopExamTimer();
      const left = remainingSeconds();
      exam.left = left;
      const el = document.getElementById("examTime");
      if (el) {
        el.textContent = formatClock(left);
        el.classList.toggle("warn", left <= exam.warnAt);
        el.classList.toggle("low", left <= 60);
      }
      if (left <= 0) submitExam(true);
    }, 250);
  }

  function currentItem() {
    return exam.paper.questions[exam.idx];
  }

  function isAnswered(i) {
    const a = exam.answers[i];
    if (a == null) return false;
    if (typeof a === "object" && a.type === "fraction") return a.n !== "" && a.d !== "";
    if (typeof a === "object" && a.type === "number") return a.v !== "";
    return true;
  }

  function unansweredCount() {
    let n = 0;
    for (let i = 0; i < exam.paper.questions.length; i++) if (!isAnswered(i)) n++;
    return n;
  }

  function persistDraft() {
    const A = app();
    if (!A || !exam || exam.submitted) return;
    const S = A.getState();
    S.examDraft = {
      mode: exam.modeId,
      startedAt: exam.startedAt,
      endsAt: exam.endsAt,
      idx: exam.idx,
      answers: exam.answers,
      paper: exam.paper
    };
    A.save();
  }

  function clearDraft() {
    const A = app();
    if (!A) return;
    const S = A.getState();
    if (S.examDraft) {
      delete S.examDraft;
      A.save();
    }
  }

  function recentForMode(modeId) {
    const A = app();
    const S = A.getState();
    if (!S.examRecent) S.examRecent = {};
    if (!S.examRecent[modeId]) S.examRecent[modeId] = { last: [], older: [] };
    return S.examRecent[modeId];
  }

  function rememberPaperIds(modeId, paper) {
    const A = app();
    const S = A.getState();
    const rec = recentForMode(modeId);
    const ids = (paper.questions || []).map((item) => item.q.id);
    rec.older = (rec.last || []).concat(rec.older || []).filter((id, i, arr) => arr.indexOf(id) === i).slice(0, 84);
    rec.last = ids.slice();
    S.examRecent[modeId] = rec;
    A.save();
  }

  function buildFreshPaper(modeId) {
    const rec = recentForMode(modeId);
    let paper = null;
    for (let t = 0; t < 16; t++) {
      paper = BANK.generatePaper(modeId, window.CHAPTERS || [], rec);
      paper.questions = paper.questions.map((item) => Object.assign({}, item, { q: prepareExamQuestion(item.q) }));
      paper.sections.forEach((sec) => {
        sec.items = sec.items.map((it) => {
          const found = paper.questions.find((x) => x.q.id === it.q.id);
          return found || it;
        });
      });
      if (!BANK.validatePaper(paper).length) break;
    }
    rememberPaperIds(modeId, paper);
    return paper;
  }

  function prepareExamQuestion(q) {
    const A = app();
    if (q.type === "choice") return A.prepareQuestion(q);
    return Object.assign({}, q);
  }

  function startExam(modeId) {
    const A = app();
    if (!A) return;
    A.stopArcadeTimer();
    stopExamTimer();
    clearDraft();
    const mode = BANK.EXAM_MODES[modeId] || BANK.EXAM_MODES.full;
    const paper = buildFreshPaper(modeId);
    const now = Date.now();
    exam = {
      modeId: modeId,
      mode: mode,
      paper: paper,
      answers: {},
      idx: 0,
      startedAt: now,
      endsAt: now + mode.minutes * 60 * 1000,
      left: mode.minutes * 60,
      warnAt: mode.minutes >= 40 ? 300 : 120,
      submitted: false,
      sheetOpen: true
    };
    persistDraft();
    exam.left = remainingSeconds();
    startTimer();
    renderExam();
  }

  function confirmStart(modeId) {
    const A = app();
    const mode = BANK.EXAM_MODES[modeId];
    const n = mode.sections.reduce((s, x) => s + x.count, 0);
    if (!confirm(mode.title + "：共 " + n + " 题，满分 " + mode.totalScore + " 分，限时 " + mode.minutes + " 分钟。\n每次进入都会重新随机抽一套新卷。考试过程中可以随时改答案，时间到会自动交卷。开始吗？")) return;
    startExam(modeId);
  }

  function saveCurrentInputs() {
    if (!exam || exam.submitted) return;
    const item = currentItem();
    const q = item.q;
    if (q.type === "number") {
      const inp = document.getElementById("examNum");
      if (inp) exam.answers[exam.idx] = { type: "number", v: inp.value.trim() };
    } else if (q.type === "fraction") {
      const n = document.getElementById("examFracN");
      const d = document.getElementById("examFracD");
      if (n && d) exam.answers[exam.idx] = { type: "fraction", n: n.value.trim(), d: d.value.trim() };
    }
  }

  function goQuestion(i) {
    saveCurrentInputs();
    exam.idx = Math.max(0, Math.min(exam.paper.questions.length - 1, i));
    persistDraft();
    renderExam();
  }

  function setChoice(val) {
    exam.answers[exam.idx] = val;
    persistDraft();
    renderExam();
  }

  function sheetHtml() {
    const A = app();
    let html = '<div class="exam-sheet">';
    exam.paper.sections.forEach((sec) => {
      html += '<div class="exam-sheet-sec"><div class="exam-sheet-title">' + A.esc(sec.name) + "</div><div class=\"exam-sheet-grid\">";
      exam.paper.questions.forEach((item, i) => {
        if (item.sectionId !== sec.id) return;
        const cls = "exam-sheet-btn" + (i === exam.idx ? " cur" : "") + (isAnswered(i) ? " done" : "");
        html += '<button class="' + cls + '" data-jump="' + i + '">' + (i + 1) + "</button>";
      });
      html += "</div></div>";
    });
    html += "</div>";
    return html;
  }

  function answerUi(item) {
    const A = app();
    const q = item.q;
    const ans = exam.answers[exam.idx];
    if (q.type === "tf") {
      const yes = ans === true;
      const no = ans === false;
      return '<div class="tf-row">' +
        '<button class="tf-btn yes' + (yes ? " picked" : "") + '" data-tf="1">✓ 对</button>' +
        '<button class="tf-btn no' + (no ? " picked" : "") + '" data-tf="0">✗ 错</button>' +
        "</div>";
    }
    if (q.type === "choice") {
      const letters = ["A", "B", "C", "D", "E"];
      return '<div class="options exam-options">' + q.options.map((opt, idx) => {
        const picked = ans === idx;
        return '<button class="opt' + (picked ? " picked" : "") + '" data-opt="' + idx + '"><b>' + letters[idx] + ".</b> " + A.rich(opt) + "</button>";
      }).join("") + "</div>";
    }
    if (q.type === "fraction") {
      const n = ans && ans.type === "fraction" ? ans.n : "";
      const d = ans && ans.type === "fraction" ? ans.d : "";
      return '<div class="frac-input">' +
        '<input id="examFracN" inputmode="numeric" aria-label="分子" placeholder="分子" value="' + A.esc(n) + '">' +
        '<span class="line"></span>' +
        '<input id="examFracD" inputmode="numeric" aria-label="分母" placeholder="分母" value="' + A.esc(d) + '">' +
        "</div><div class=\"exam-hint\">请填写分子和分母，可随时修改</div>";
    }
    const v = ans && ans.type === "number" ? ans.v : (typeof ans === "number" || typeof ans === "string" ? ans : "");
    return '<div class="num-input">' +
      '<input id="examNum" inputmode="decimal" aria-label="答案" placeholder="填数字" value="' + A.esc(v) + '">' +
      (q.unit ? '<span class="unit">' + A.esc(q.unit) + "</span>" : "") +
      "</div><div class=\"exam-hint\">填写数字后可跳到其他题，交卷前都能修改</div>";
  }

  function renderExam() {
    const A = app();
    if (!exam) return;
    const item = currentItem();
    const q = item.q;
    const total = exam.paper.questions.length;
    const done = total - unansweredCount();
    const left = remainingSeconds();
    const unitName = BANK.UNIT_TITLE[item.unit] || (item.ch && item.ch.title) || "";

    A.appEl().innerHTML = A.header() +
      '<main class="panel exam-panel">' +
        '<div class="exam-hud">' +
          '<button class="ghost" id="examExit">← 离开考场</button>' +
          '<div class="exam-hud-title">' + A.esc(exam.mode.title) + " · " + exam.mode.minutes + " 分钟</div>" +
          '<div id="examTime" class="exam-timer' + (left <= exam.warnAt ? " warn" : "") + (left <= 60 ? " low" : "") + '">' + formatClock(left) + "</div>" +
        "</div>" +
        '<div class="exam-meta">' +
          '<span class="tag">' + A.esc(item.sectionName) + " · 每题 " + item.points + " 分</span>" +
          '<span class="tag blue">第 ' + (exam.idx + 1) + " / " + total + " 题</span>" +
          '<span class="tag">已答 ' + done + " / " + total + "</span>" +
          (unitName ? '<span class="tag blue">' + A.esc(unitName) + "</span>" : "") +
        "</div>" +
        '<button class="exam-sheet-toggle" id="toggleSheet">' + (exam.sheetOpen ? "收起答题卡 ▲" : "打开答题卡 ▼") + "</button>" +
        (exam.sheetOpen ? sheetHtml() : "") +
        '<div class="question" data-qid="' + A.esc(q.id) + '" data-section="' + A.esc(item.sectionId) + '">' + (q.type === "tf" ? "判断：" : "") + A.rich(q.q) + "</div>" +
        '<div class="figwrap">' + A.figure(q.fig) + "</div>" +
        '<div class="answer-area">' + answerUi(item) + "</div>" +
        '<div class="actions exam-nav">' +
          '<button class="ghost" id="examPrev"' + (exam.idx === 0 ? " disabled" : "") + ">← 上一题</button>" +
          '<button class="ghost" id="examNext"' + (exam.idx + 1 >= total ? " disabled" : "") + ">下一题 →</button>" +
          '<button class="accent" id="examSubmit">交卷</button>' +
        "</div>" +
      "</main>";

    A.bindCommon();
    document.getElementById("examExit").onclick = () => {
      A.SFX.click();
      saveCurrentInputs();
      persistDraft();
      if (confirm("离开后可以稍后继续这场考试（计时不会暂停）。确定返回首页吗？")) {
        stopExamTimer();
        A.menu();
      }
    };
    document.getElementById("toggleSheet").onclick = () => {
      A.SFX.click();
      saveCurrentInputs();
      exam.sheetOpen = !exam.sheetOpen;
      renderExam();
    };
    A.appEl().querySelectorAll("[data-jump]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      goQuestion(+b.dataset.jump);
    });
    const prev = document.getElementById("examPrev");
    if (prev) prev.onclick = () => { A.SFX.click(); goQuestion(exam.idx - 1); };
    const next = document.getElementById("examNext");
    if (next) next.onclick = () => { A.SFX.click(); goQuestion(exam.idx + 1); };
    document.getElementById("examSubmit").onclick = () => { A.SFX.click(); requestSubmit(); };

    if (q.type === "tf") {
      A.appEl().querySelectorAll("[data-tf]").forEach((b) => b.onclick = () => {
        A.SFX.click();
        setChoice(b.dataset.tf === "1");
      });
    } else if (q.type === "choice") {
      A.appEl().querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
        A.SFX.click();
        setChoice(+b.dataset.opt);
      });
    } else {
      const saveNow = () => { saveCurrentInputs(); persistDraft(); };
      A.appEl().querySelectorAll("input").forEach((inp) => {
        inp.oninput = saveNow;
        inp.onkeydown = (e) => {
          if (e.key === "Enter") {
            saveNow();
            if (exam.idx + 1 < total) goQuestion(exam.idx + 1);
          }
        };
      });
    }
    window.scrollTo(0, 0);
  }

  function requestSubmit() {
    saveCurrentInputs();
    const left = unansweredCount();
    if (left > 0) {
      if (!confirm("还有 " + left + " 题未作答。确定交卷吗？未作答的题目按 0 分计。")) return;
    } else if (!confirm("全部题目都已作答。确定交卷并查看成绩报告吗？")) {
      return;
    }
    submitExam(false);
  }

  function userValue(item, raw) {
    const q = item.q;
    if (raw == null) return { empty: true, val: null, text: "未作答" };
    if (q.type === "tf") return { empty: false, val: raw, text: raw ? "对" : "错" };
    if (q.type === "choice") return { empty: false, val: raw, text: q.options[raw] };
    if (q.type === "fraction") {
      const n = parseInt(raw.n, 10), d = parseInt(raw.d, 10);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 0) return { empty: true, val: null, text: "未作答" };
      return { empty: false, val: [n, d], text: n + "/" + d };
    }
    const v = Number(raw.v);
    if (raw.v === "" || !Number.isFinite(v)) return { empty: true, val: null, text: "未作答" };
    return { empty: false, val: v, text: String(raw.v) };
  }

  function submitExam(auto) {
    const A = app();
    if (!exam || exam.submitted) return;
    saveCurrentInputs();
    stopExamTimer();
    exam.submitted = true;
    const usedMs = Date.now() - exam.startedAt;
    const S = A.getState();
    const details = [];
    let score = 0;
    const sectionStat = {};
    exam.mode.sections.forEach((sec) => {
      sectionStat[sec.id] = { name: sec.name, total: sec.count, pointsEach: sec.points, right: 0, earned: 0, max: sec.count * sec.points };
    });
    const unitStat = {};

    exam.paper.questions.forEach((item, i) => {
      const parsed = userValue(item, exam.answers[i]);
      const ok = !parsed.empty && A.checkAnswer(item.q, parsed.val);
      const earned = ok ? item.points : 0;
      score += earned;
      const st = sectionStat[item.sectionId];
      if (ok) { st.right++; st.earned += earned; }
      const uid = item.unit || (item.ch && item.ch.id) || "review";
      if (!unitStat[uid]) unitStat[uid] = { id: uid, name: BANK.UNIT_TITLE[uid] || uid, answered: 0, right: 0, wrong: 0 };
      unitStat[uid].answered++;
      if (ok) unitStat[uid].right++;
      else unitStat[uid].wrong++;

      A.recordOutcome(item.q, item.ch.id || uid, ok, parsed.text, false);
      details.push(snapshotDetail(item, i, parsed, ok, earned, uid));
    });

    const max = exam.mode.totalScore;
    const pct = Math.round((score / max) * 100);
    const badge = gradeBadge(pct);
    const wrongCount = details.filter((d) => !d.ok).length;
    const unanswered = details.filter((d) => isUnansweredDetail(d)).length;
    const record = {
      id: makeExamId(),
      mode: exam.modeId,
      title: exam.mode.title,
      at: Date.now(),
      usedMs: usedMs,
      score: score,
      max: max,
      pct: pct,
      badge: badge,
      auto: !!auto,
      totalCount: details.length,
      wrongCount: wrongCount,
      unansweredCount: unanswered,
      sectionStat: sectionStat,
      unitStat: unitStat,
      details: details
    };
    persistHistoryRecord(record);
    if (!S.examBest) S.examBest = {};
    const prev = S.examBest[exam.modeId] || { best: 0, attempts: 0, bestPct: 0 };
    S.examBest[exam.modeId] = {
      best: Math.max(prev.best || 0, score),
      bestPct: Math.max(prev.bestPct || 0, pct),
      attempts: (prev.attempts || 0) + 1
    };
    const coinGain = Math.max(4, Math.round(score / 4));
    const xpGain = Math.max(8, Math.round(score / 2));
    S.coins += coinGain;
    S.xp += xpGain;
    clearDraft();
    A.save();
    A.SFX.fanfare();
    if (pct >= 80) A.burstConfetti(36);

    exam.report = Object.assign({}, record, {
      coinGain: coinGain,
      xpGain: xpGain
    });
    reportFilter = "all";
    renderReport();
  }

  function sectionRowsHtml(A, r) {
    const stat = r.sectionStat || {};
    const mode = BANK.EXAM_MODES[r.mode];
    const sections = mode && mode.sections ? mode.sections : Object.keys(stat).map((id) => ({ id: id, name: (stat[id] && stat[id].name) || id }));
    return sections.map((sec) => {
      const st = stat[sec.id] || { right: 0, total: 0, earned: 0, max: 0 };
      return "<tr><td>" + A.esc(sec.name) + "</td><td>" + st.right + " / " + st.total + "</td><td>" + st.earned + " / " + st.max + "</td></tr>";
    }).join("");
  }

  function reviewCardsHtml(A, details, filter) {
    const list = (details || []).filter((d) => filter === "all" || !d.ok);
    if (!list.length) return '<p class="exam-hint">这一栏没有题目。</p>';
    return list.map((d) => {
      const unanswered = isUnansweredDetail(d);
      const userLabel = unanswered ? "未作答" : (d.userText || "");
      return '<div class="exam-review-card ' + (d.ok ? "ok" : "bad") + '">' +
        '<div class="row"><span class="tag">' + A.esc(d.sectionName) + " · 第 " + (d.i + 1) + " 题</span>" +
        '<span class="tag blue">' + A.esc(d.unitName || "") + "</span>" +
        '<span class="tag ' + (d.ok ? "" : "red") + '">' + (d.ok ? "正确 +" + d.earned + " 分" : "错误 0 分") + "</span></div>" +
        '<div class="exam-review-q">' + (detailType(d) === "tf" ? "判断：" : "") + A.rich(detailPrompt(d)) + "</div>" +
        '<div class="figwrap">' + A.figure(detailFig(d)) + "</div>" +
        (detailType(d) === "choice" && Array.isArray(d.options) && d.options.length
          ? '<div class="exam-review-opts">' + d.options.map((opt, idx) => {
              const letters = ["A", "B", "C", "D", "E"];
              return "<div>" + letters[idx] + ". " + A.rich(opt) + "</div>";
            }).join("") + "</div>"
          : "") +
        "<div>你的答案：<b class=\"" + (unanswered ? "exam-unanswered" : "") + "\">" + A.esc(userLabel) + "</b></div>" +
        "<div>正确答案：<b>" + A.rich(detailCorrect(d)) + "</b></div>" +
        "<div>解析：" + A.rich(detailExplain(d)) + "</div>" +
        "</div>";
    }).join("");
  }

  function unitSummaryHtml(A, r) {
    const unitStat = r.unitStat || {};
    const weak = Object.keys(unitStat).map((k) => unitStat[k]).filter((u) => u.wrong > 0)
      .sort((a, b) => b.wrong - a.wrong || a.right - b.right);
    const strong = Object.keys(unitStat).map((k) => unitStat[k]).filter((u) => u.wrong === 0 && u.answered > 0);
    return '<div class="exam-units">' +
      "<h3>单元掌握情况</h3>" +
      (strong.length ? "<p>掌握较好：" + strong.map((u) => A.esc(u.name)).join("、") + "</p>" : "") +
      (weak.length
        ? "<p>需要加强：" + weak.map((u) => A.esc(u.name) + "（错 " + u.wrong + " 题）").join("、") +
          (r._archived ? "。</p>" : "。错题已收入错题本。</p>")
        : "<p>这次没有错题，继续保持！</p>") +
    "</div>";
  }

  function renderScoreReport(r, opts) {
    const A = app();
    opts = opts || {};
    const archived = !!opts.archived;
    const filter = archived ? archiveReviewFilter : reportFilter;
    const badge = r.badge || gradeBadge(r.pct || 0);
    const title = r.title || (BANK.EXAM_MODES[r.mode] && BANK.EXAM_MODES[r.mode].title) || "试卷";
    const details = hasDetails(r) ? r.details : [];
    const review = details.length
      ? reviewCardsHtml(A, details, filter)
      : '<p class="exam-hint">这份旧记录只保存了成绩摘要，当时还没有保存逐题详情。</p>';

    A.appEl().innerHTML = A.header() +
      '<main class="panel exam-report">' +
        (archived
          ? '<div class="exam-archive-nav">' +
              '<button class="ghost" id="archiveBackList">← 返回历史试卷</button>' +
              '<button class="ghost" id="archiveBackHome">← 返回主页</button>' +
            "</div>"
          : "") +
        '<div class="tag">' + A.esc(title) + (archived ? " · 历史试卷" : " · 成绩报告单") +
          (r.auto ? " · 到点自动交卷" : "") + "</div>" +
        (archived ? '<p class="exam-archive-when">考试时间 ' + A.esc(formatLocalDateTime(r.at)) + "</p>" : "") +
        "<h2>" + badge.stars + " " + badge.label + "</h2>" +
        '<div class="exam-scoreline"><b>' + r.score + "</b> / " + r.max + " 分　百分制 <b>" + r.pct + "</b> 分</div>" +
        "<p>用时 " + formatUsed(r.usedMs || 0) +
          (!archived && r.coinGain != null ? "　获得 +" + r.coinGain + " ⭐　经验 +" + r.xpGain + " XP" : "") +
          (typeof r.wrongCount === "number"
            ? "　" + (r.wrongCount ? "错 " + r.wrongCount + " 题" : "全对 🎉") +
              (r.unansweredCount ? "　未答 " + r.unansweredCount + " 题" : "")
            : "") +
        "</p>" +
        (r.sectionStat
          ? '<table class="exam-table"><thead><tr><th>题型</th><th>答对</th><th>得分</th></tr></thead><tbody>' + sectionRowsHtml(A, r) + "</tbody></table>"
          : "") +
        (r.unitStat ? unitSummaryHtml(A, Object.assign({}, r, { _archived: archived })) : "") +
        (details.length
          ? '<div class="row exam-filter">' +
              '<button class="chip' + (filter === "all" ? " active" : "") + '" data-rf="all">全部题目</button>' +
              '<button class="chip' + (filter === "wrong" ? " active" : "") + '" data-rf="wrong">只看错题</button>' +
            "</div>"
          : "") +
        '<div class="exam-review-list">' + review + "</div>" +
        '<div class="actions">' +
          (archived
            ? '<button class="ghost" id="archiveBackListBottom">← 返回历史试卷</button>' +
              '<button class="primary" id="archiveBackHomeBottom">← 返回主页</button>'
            : '<button class="ghost" id="examHome">返回主页</button>' +
              '<button class="ghost" id="examHistoryFromReport">📂 查看历史试卷</button>' +
              '<button class="primary" id="examAgain">再来一套新卷</button>') +
        "</div>" +
      "</main>";

    A.bindCommon();
    A.appEl().querySelectorAll("[data-rf]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      if (archived) {
        archiveReviewFilter = b.dataset.rf;
        renderArchiveReview();
      } else {
        reportFilter = b.dataset.rf;
        renderReport();
      }
    });
    if (archived) {
      const backList = () => { A.SFX.click(); archiveReviewId = null; renderArchive(); };
      const backHome = () => { A.SFX.click(); exam = null; archiveReviewId = null; A.menu(); };
      ["archiveBackList", "archiveBackListBottom"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.onclick = backList;
      });
      ["archiveBackHome", "archiveBackHomeBottom"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.onclick = backHome;
      });
    } else {
      document.getElementById("examHome").onclick = () => { A.SFX.click(); exam = null; A.menu(); };
      document.getElementById("examHistoryFromReport").onclick = () => { A.SFX.click(); openArchive("all"); };
      document.getElementById("examAgain").onclick = () => { A.SFX.click(); startExam(exam.modeId); };
    }
    window.scrollTo(0, 0);
  }

  function renderReport() {
    if (!exam || !exam.report) return;
    renderScoreReport(exam.report, { archived: false });
  }

  function filteredHistory() {
    return historyRecords().filter((rec) => archiveFilter === "all" || rec.mode === archiveFilter);
  }

  function historySummary(list) {
    if (!list.length) return { count: 0, avgPct: 0, bestPct: 0 };
    let sum = 0, best = 0;
    list.forEach((rec) => {
      const pct = typeof rec.pct === "number" ? rec.pct : 0;
      sum += pct;
      if (pct > best) best = pct;
    });
    return { count: list.length, avgPct: Math.round(sum / list.length), bestPct: best };
  }

  function wrongLabel(rec) {
    if (!hasDetails(rec) && typeof rec.wrongCount !== "number") return "错题详情未保存";
    const wrong = typeof rec.wrongCount === "number" ? rec.wrongCount : 0;
    const unanswered = typeof rec.unansweredCount === "number" ? rec.unansweredCount : 0;
    if (!wrong && !unanswered) return "全对 🎉";
    let text = wrong ? "错 " + wrong + " 题" : "全对 🎉";
    if (unanswered) text += " · 未答 " + unanswered + " 题";
    return text;
  }

  function scoreLabel(rec) {
    const badge = rec.badge || (typeof rec.pct === "number" ? gradeBadge(rec.pct) : null);
    let text = rec.score + " / " + rec.max + " 分 · " + rec.pct + "%";
    if (badge) text += " · " + badge.label + " " + badge.stars;
    return text;
  }

  function modeTitle(rec) {
    if (rec.title) return rec.title;
    if (rec.mode === "quiz") return "随堂小测";
    if (rec.mode === "full") return "综合测试";
    return "试卷";
  }

  function renderArchive() {
    const A = app();
    archiveReviewId = null;
    const all = historyRecords();
    const list = filteredHistory();
    const sum = historySummary(list);
    const cards = list.map((rec) => {
      const detailed = hasDetails(rec);
      const canWrong = detailed && rec.wrongCount > 0;
      return '<article class="exam-history-card" data-exam-id="' + A.esc(rec.id) + '">' +
        '<div class="exam-history-top">' +
          '<div class="exam-history-when">' + A.esc(formatLocalDateTime(rec.at)) + "</div>" +
          '<button class="exam-history-del" data-del="' + A.esc(rec.id) + '" aria-label="删除这份试卷">删除</button>' +
        "</div>" +
        '<div class="row">' +
          '<span class="tag ' + (rec.mode === "quiz" ? "" : "blue") + '">' + A.esc(modeTitle(rec)) + "</span>" +
          (rec.auto ? '<span class="tag red">到点自动交卷</span>' : "") +
        "</div>" +
        '<div class="exam-history-meta">用时 ' + A.esc(formatUsed(rec.usedMs || 0)) + "</div>" +
        '<div class="exam-history-score">' + A.esc(scoreLabel(rec)) + "</div>" +
        '<div class="exam-history-wrong">' + A.esc(wrongLabel(rec)) + "</div>" +
        (detailed
          ? ""
          : '<p class="exam-hint">这份旧记录只保存了成绩摘要，当时还没有保存逐题详情。</p>') +
        '<div class="exam-history-actions">' +
          (canWrong ? '<button class="accent" data-review-wrong="' + A.esc(rec.id) + '">查看错题</button>' : "") +
          (detailed ? '<button class="primary" data-review-all="' + A.esc(rec.id) + '">重温整卷</button>' : "") +
        "</div>" +
      "</article>";
    }).join("") || '<p class="exam-hint">还没有历史试卷。完成一次综合测试或随堂小测后，就会出现在这里。</p>';

    A.appEl().innerHTML = A.header() +
      '<main class="panel exam-archive">' +
        '<div class="exam-archive-nav">' +
          '<button class="ghost" id="archiveHome">← 返回主页</button>' +
        "</div>" +
        "<h2>📂 历史试卷</h2>" +
        '<p class="exam-hint">每次交卷都会留下日期、用时、得分和逐题解析，方便以后重温。</p>' +
        '<div class="row exam-filter">' +
          '<button class="chip' + (archiveFilter === "all" ? " active" : "") + '" data-af="all">全部</button>' +
          '<button class="chip' + (archiveFilter === "full" ? " active" : "") + '" data-af="full">综合测试</button>' +
          '<button class="chip' + (archiveFilter === "quiz" ? " active" : "") + '" data-af="quiz">随堂小测</button>' +
        "</div>" +
        (list.length
          ? '<div class="exam-history-summary">已完成 <b>' + sum.count + "</b> 份　平均 <b>" + sum.avgPct +
            "%</b>　最高 <b>" + sum.bestPct + "%</b></div>"
          : "") +
        '<div class="exam-history-list">' + cards + "</div>" +
      "</main>";

    A.bindCommon();
    document.getElementById("archiveHome").onclick = () => { A.SFX.click(); A.menu(); };
    A.appEl().querySelectorAll("[data-af]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      archiveFilter = b.dataset.af;
      renderArchive();
    });
    A.appEl().querySelectorAll("[data-review-all]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      openArchiveReview(b.dataset.reviewAll, "all");
    });
    A.appEl().querySelectorAll("[data-review-wrong]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      openArchiveReview(b.dataset.reviewWrong, "wrong");
    });
    A.appEl().querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      A.SFX.click();
      deleteHistoryRecord(b.dataset.del);
    });
    window.scrollTo(0, 0);
  }

  function renderArchiveReview() {
    const rec = findHistoryRecord(archiveReviewId);
    if (!rec) {
      renderArchive();
      return;
    }
    renderScoreReport(rec, { archived: true });
  }

  function openArchive(filter) {
    archiveFilter = filter || "all";
    archiveReviewId = null;
    renderArchive();
  }

  function openArchiveReview(id, filter) {
    archiveReviewId = id;
    archiveReviewFilter = filter === "wrong" ? "wrong" : "all";
    renderArchiveReview();
  }

  function deleteHistoryRecord(id) {
    const A = app();
    if (!confirm("确定删除这份历史试卷吗？删除后无法恢复。")) return;
    const S = A.getState();
    S.examHistory = historyRecords().filter((rec) => rec.id !== id);
    A.save();
    renderArchive();
  }

  function homeCardsHtml() {
    const A = app();
    const S = A.getState();
    const best = S.examBest || {};
    const historyCount = Array.isArray(S.examHistory) ? S.examHistory.length : 0;
    function sub(modeId, fallback) {
      const b = best[modeId];
      if (b && b.attempts) return "最高 " + b.best + " 分 · 已考 " + b.attempts + " 次";
      return fallback;
    }
    return '<section class="exam-banner">' +
      '<div class="exam-banner-head"><b>📝 模拟考场</b><span>综合全册知识 · 限时交卷 · 自动出成绩报告</span></div>' +
      '<div class="exam-banner-grid">' +
        '<button class="exam-entry full" id="goExamFull">' +
          '<div class="exam-entry-title">📝 综合测试（40分钟 · 28题）</div>' +
          '<div class="exam-entry-sub">选择 8 · 判断 8 · 填空 8 · 解决问题 4　满分 100 分</div>' +
          '<div class="exam-entry-stat">' + A.esc(sub("full", "还没有考过 · 点此开始")) + "</div>" +
        "</button>" +
        '<button class="exam-entry quiz" id="goExamQuiz">' +
          '<div class="exam-entry-title">⚡ 随堂小测（10分钟 · 7题）</div>' +
          '<div class="exam-entry-sub">选择 2 · 判断 2 · 填空 2 · 解决问题 1　满分 25 分</div>' +
          '<div class="exam-entry-stat">' + A.esc(sub("quiz", "还没有考过 · 点此开始")) + "</div>" +
        "</button>" +
      "</div>" +
      '<button class="exam-history-entry" id="goExamHistory">📂 历史试卷（' + historyCount + " 份）</button>" +
    "</section>";
  }

  function bindHome() {
    const A = app();
    const f = document.getElementById("goExamFull");
    const q = document.getElementById("goExamQuiz");
    const h = document.getElementById("goExamHistory");
    if (f) f.onclick = () => { A.SFX.click(); confirmStart("full"); };
    if (q) q.onclick = () => { A.SFX.click(); confirmStart("quiz"); };
    if (h) h.onclick = () => { A.SFX.click(); openArchive("all"); };
  }

  window.ExamUI = {
    startExam: startExam,
    confirmStart: confirmStart,
    stopExamTimer: stopExamTimer,
    homeCardsHtml: homeCardsHtml,
    bindHome: bindHome,
    openArchive: openArchive,
    isExamActive: () => !!(exam && !exam.submitted),
    currentPaperIds: () => (exam && exam.paper ? exam.paper.questions.map((item) => item.q.id) : [])
  };
  window.startTimedExam = confirmStart;

  if (window.MathLearnApp && document.querySelector("main.menu")) {
    window.MathLearnApp.menu();
  }
})();
