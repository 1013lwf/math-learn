// 《分数披萨店》纯规则引擎 —— 接入 Game-Anything Kernel (window.GAKernel)
(function (global) {
  const STORAGE_KEY = 'ga-fraction-pizza-save-v1';

  const CUSTOMERS = [
    { id: 'bear', name: '胖胖熊', emoji: '🐻', color: '#d98a4e', cheek: '#f6b29a', hat: '#e85d3f' },
    { id: 'bunny', name: '雪球兔', emoji: '🐰', color: '#fff7f0', cheek: '#ffb6c1', hat: '#f2a93b' },
    { id: 'cat', name: '橘子猫', emoji: '🐱', color: '#f5a642', cheek: '#f79c84', hat: '#4ca66b' },
    { id: 'panda', name: '团团熊猫', emoji: '🐼', color: '#ffffff', cheek: '#f4a3a8', hat: '#3d8bc9' },
    { id: 'fox', name: '机灵狐', emoji: '🦊', color: '#e67535', cheek: '#f7b497', hat: '#8a5bd6' },
    { id: 'dino', name: '小萌龙', emoji: '🦖', color: '#58b368', cheek: '#f7b2a6', hat: '#f0625d' },
  ];

  const TOPPINGS = {
    cheese: { id: 'cheese', name: '香浓芝士', icon: '🧀', color: '#ffd24c', accent: '#f4a62a' },
    pepperoni: { id: 'pepperoni', name: '意式腊肠', icon: '🍕', color: '#d9483b', accent: '#9e261b' },
    mushroom: { id: 'mushroom', name: '鲜香蘑菇', icon: '🍄', color: '#d7c2a3', accent: '#8c6e54' },
    corn: { id: 'corn', name: '甜脆玉米', icon: '🌽', color: '#ffe14d', accent: '#e0a91f' },
    basil: { id: 'basil', name: '翠绿罗勒', icon: '🌿', color: '#55a65b', accent: '#2f6e35' },
  };

  const KNIVES = [2, 3, 4, 6, 8];

  const SHIFT_META = {
    1: {
      id: 1,
      title: '第 1 关 · 认识几分之几',
      short: '第 1 关',
      subtitle: '选等分切片刀，点选对应份数装盘出餐',
      goalCount: 5,
      endless: false,
    },
    2: {
      id: 2,
      title: '第 2 关 · 披萨比大小',
      short: '第 2 关',
      subtitle: '切出两张同尺寸披萨，端出更大或更小的那份',
      goalCount: 5,
      endless: false,
    },
    3: {
      id: 3,
      title: '第 3 关 · 拼盘加减与整张 1',
      short: '第 3 关',
      subtitle: '双拼加单 & 整张切走减单，玩懂同分母加减',
      goalCount: 5,
      endless: false,
    },
    4: {
      id: 4,
      title: '无尽营业 · 店长冲分赛',
      short: '无尽营业',
      subtitle: '混合全部订单，连击冲高分！3 颗心机会',
      goalCount: 999,
      endless: true,
    },
  };

  const SHIFT1_POOL = [
    { n: 1, d: 2, topping: 'pepperoni', say: '我要 1/2 张腊肠披萨！' },
    { n: 1, d: 3, topping: 'cheese', say: '来 1/3 张香浓芝士披萨～' },
    { n: 1, d: 4, topping: 'corn', say: '请给我 1/4 张玉米披萨！' },
    { n: 3, d: 4, topping: 'pepperoni', say: '好饿呀！我要 3/4 张披萨！' },
    { n: 2, d: 3, topping: 'mushroom', say: '帮我装 2/3 张蘑菇披萨！' },
    { n: 2, d: 6, topping: 'basil', say: '只要 2/6 张罗勒披萨就好～' },
    { n: 5, d: 6, topping: 'cheese', say: '聚会要 5/6 张芝士披萨！' },
    { n: 3, d: 8, topping: 'corn', say: '请切 3/8 张玉米披萨给我！' },
    { n: 5, d: 8, topping: 'pepperoni', say: '我要 5/8 张腊肠披萨！' },
    { n: 7, d: 8, topping: 'mushroom', say: '大份 7/8 张蘑菇披萨，谢谢！' },
  ];

  const SHIFT2_POOL = [
    { a: { n: 1, d: 3 }, b: { n: 1, d: 4 }, want: 'bigger', say: '大胃王要吃【更大】的那份！比比 1/3 和 1/4' },
    { a: { n: 1, d: 6 }, b: { n: 1, d: 2 }, want: 'bigger', say: '我要【更大】的那份！比比 1/6 和 1/2' },
    { a: { n: 3, d: 8 }, b: { n: 5, d: 8 }, want: 'bigger', say: '肚子咕咕叫，给我【更大】的！比比 3/8 和 5/8' },
    { a: { n: 1, d: 4 }, b: { n: 1, d: 8 }, want: 'smaller', say: '小鸟胃只要【更小】的那份！比比 1/4 和 1/8' },
    { a: { n: 5, d: 6 }, b: { n: 2, d: 6 }, want: 'smaller', say: '吃不下太多，给我【更小】的！比比 5/6 和 2/6' },
    { a: { n: 1, d: 2 }, b: { n: 1, d: 3 }, want: 'bigger', say: '同分子比大小，端出【更大】的！1/2 和 1/3' },
    { a: { n: 2, d: 4 }, b: { n: 3, d: 4 }, want: 'bigger', say: '分母一样看分子，端出【更大】的！2/4 和 3/4' },
    { a: { n: 1, d: 3 }, b: { n: 1, d: 6 }, want: 'smaller', say: '请把【更小】的那份端给我！1/3 和 1/6' },
  ];

  const SHIFT3_POOL = [
    {
      kind: 'add',
      d: 8,
      n1: 2,
      t1: 'cheese',
      n2: 3,
      t2: 'mushroom',
      say: '双拼加单！2/8 芝士 + 3/8 蘑菇，合起来给我！',
    },
    {
      kind: 'sub',
      d: 6,
      startN: 6,
      cutN: 2,
      fromWhole: true,
      topping: 'pepperoni',
      say: '一整张 1 切走 2/6，把【剩下的】端给我！',
    },
    {
      kind: 'add',
      d: 6,
      n1: 1,
      t1: 'corn',
      n2: 4,
      t2: 'pepperoni',
      say: '双拼加单！1/6 玉米 + 4/6 腊肠，一起装盘！',
    },
    {
      kind: 'sub',
      d: 4,
      startN: 4,
      cutN: 1,
      fromWhole: true,
      topping: 'cheese',
      say: '一整张 1 切走 1/4，【剩下的】归我吃！',
    },
    {
      kind: 'sub',
      d: 8,
      startN: 7,
      cutN: 3,
      fromWhole: false,
      topping: 'basil',
      say: '现有 7/8 披萨，切走 3/8，【剩下的】给我！',
    },
    {
      kind: 'add',
      d: 4,
      n1: 1,
      t1: 'cheese',
      n2: 2,
      t2: 'basil',
      say: '双拼加单！1/4 芝士 + 2/4 罗勒，合起来端给我！',
    },
    {
      kind: 'sub',
      d: 8,
      startN: 8,
      cutN: 5,
      fromWhole: true,
      topping: 'corn',
      say: '一整张 1 切走 5/8，【剩下的】给我！',
    },
  ];

  function loadProgress() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: parsed.stars || {},
          endlessBest: Number(parsed.endlessBest) || 0,
          bestScore: Number(parsed.bestScore) || 0,
        };
      }
    } catch (_) {}
    return { stars: {}, endlessBest: 0, bestScore: 0 };
  }

  function saveProgress(progress) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      }
    } catch (_) {}
  }

  function makeBoard(d, fillCount, topping) {
    const wedges = [];
    for (let i = 0; i < d; i++) {
      wedges.push({
        selected: i < fillCount,
        topping: i < fillCount ? topping : null,
      });
    }
    return { slices: d, wedges, sliced: d > 1 };
  }

  function createOrder(shiftId, index, tools) {
    const customer = CUSTOMERS[(index + tools.int(0, CUSTOMERS.length - 1)) % CUSTOMERS.length];
    let effectiveShift = shiftId;
    if (shiftId === 4) {
      const cycle = [1, 2, 3];
      effectiveShift = cycle[index % 3];
    }

    if (effectiveShift === 1) {
      const tpl = SHIFT1_POOL[(index * 2 + tools.int(0, 1)) % SHIFT1_POOL.length];
      return {
        uid: 'ord-' + index + '-' + tpl.n + '-' + tpl.d,
        mode: 'basic',
        customer,
        targetN: tpl.n,
        targetD: tpl.d,
        topping: tpl.topping,
        say: tpl.say,
        board: { slices: 1, wedges: [{ selected: false, topping: null }], sliced: false },
      };
    }

    if (effectiveShift === 2) {
      const tpl = SHIFT2_POOL[(index + tools.int(0, 1)) % SHIFT2_POOL.length];
      const valA = tpl.a.n / tpl.a.d;
      const valB = tpl.b.n / tpl.b.d;
      const answerSide = tpl.want === 'bigger' ? (valA > valB ? 'A' : 'B') : (valA < valB ? 'A' : 'B');
      return {
        uid: 'ord-' + index + '-cmp',
        mode: 'compare',
        customer,
        a: { n: tpl.a.n, d: tpl.a.d, topping: 'pepperoni' },
        b: { n: tpl.b.n, d: tpl.b.d, topping: 'cheese' },
        want: tpl.want,
        answerSide,
        say: tpl.say,
        activeSide: 'A',
        chosenSide: null,
        boardA: { slices: 1, wedges: [{ selected: false, topping: null }], sliced: false },
        boardB: { slices: 1, wedges: [{ selected: false, topping: null }], sliced: false },
      };
    }

    const tpl = SHIFT3_POOL[index % SHIFT3_POOL.length];
    if (tpl.kind === 'add') {
      return {
        uid: 'ord-' + index + '-add',
        mode: 'add',
        customer,
        targetD: tpl.d,
        n1: tpl.n1,
        t1: tpl.t1,
        n2: tpl.n2,
        t2: tpl.t2,
        targetTotal: tpl.n1 + tpl.n2,
        say: tpl.say,
        activeTopping: tpl.t1,
        board: { slices: 1, wedges: [{ selected: false, topping: null }], sliced: false },
      };
    }

    return {
      uid: 'ord-' + index + '-sub',
      mode: 'sub',
      customer,
      targetD: tpl.d,
      startN: tpl.startN,
      cutN: tpl.cutN,
      remainN: tpl.startN - tpl.cutN,
      fromWhole: tpl.fromWhole,
      topping: tpl.topping,
      say: tpl.say,
      board: { slices: 1, wedges: [{ selected: false, topping: null }], sliced: false },
    };
  }

  function countSelected(board) {
    return board.wedges.reduce(function (acc, w) { return acc + (w.selected ? 1 : 0); }, 0);
  }

  function countByTopping(board, t) {
    return board.wedges.reduce(function (acc, w) { return acc + (w.selected && w.topping === t ? 1 : 0); }, 0);
  }

  function evaluateOrder(order) {
    if (order.mode === 'basic') {
      if (!order.board.sliced) {
        return {
          ok: false,
          hint: '先把披萨用「' + order.targetD + ' 等分」切片刀切开，再点选 ' + order.targetN + ' 块哦！',
        };
      }
      const d = order.board.slices;
      const n = countSelected(order.board);
      if (d === order.targetD && n === order.targetN) {
        return { ok: true, exact: true, praise: '太棒了！正好是 ' + order.targetN + '/' + order.targetD + ' 张披萨！' };
      }
      if (n > 0 && n * order.targetD === order.targetN * d) {
        return {
          ok: true,
          exact: false,
          praise: '哇！' + n + '/' + d + ' 和 ' + order.targetN + '/' + order.targetD + ' 一样大，真聪明！',
        };
      }
      if (d !== order.targetD) {
        return {
          ok: false,
          hint: '分母是 ' + order.targetD + '，要平均切成 ' + order.targetD + ' 份哦！你现在切成了 ' + d + ' 份。',
        };
      }
      return {
        ok: false,
        hint: '已经切好 ' + d + ' 份啦！分子是 ' + order.targetN + '，应该点选 ' + order.targetN + ' 块（你选了 ' + n + ' 块）。',
      };
    }

    if (order.mode === 'compare') {
      const aOk = order.boardA.sliced && order.boardA.slices === order.a.d && countSelected(order.boardA) === order.a.n;
      const bOk = order.boardB.sliced && order.boardB.slices === order.b.d && countSelected(order.boardB) === order.b.n;
      if (!aOk) {
        return {
          ok: false,
          hint: '先在左盘 A 切出 ' + order.a.n + '/' + order.a.d + '（选 ' + order.a.d + ' 等分，点 ' + order.a.n + ' 块）来比大小！',
        };
      }
      if (!bOk) {
        return {
          ok: false,
          hint: '再在右盘 B 切出 ' + order.b.n + '/' + order.b.d + '（选 ' + order.b.d + ' 等分，点 ' + order.b.n + ' 块）来比大小！',
        };
      }
      if (!order.chosenSide) {
        return {
          ok: false,
          hint: '两张披萨都切好啦！点选你觉得【' + (order.want === 'bigger' ? '更大' : '更小') + '】的那一盘，再点出餐！',
        };
      }
      if (order.chosenSide === order.answerSide) {
        const ruleTip = order.a.n === order.b.n
          ? '分子相同，分母越小每块越大！'
          : '分母相同，分子越大份数越多！';
        return { ok: true, exact: true, praise: '眼光真准！' + ruleTip };
      }
      const ruleHint = order.a.n === order.b.n
        ? '看面积！分子都是 ' + order.a.n + ' 时，平均分的份数越少，每一块反而越大哦！'
        : '看份数！分母都是 ' + order.a.d + ' 时，分子越大，占的份数就越多哦！';
      return { ok: false, hint: ruleHint };
    }

    if (order.mode === 'add') {
      if (!order.board.sliced || order.board.slices !== order.targetD) {
        return {
          ok: false,
          hint: '同分母相加分母不变！先把披萨平均切成 ' + order.targetD + ' 份。',
        };
      }
      const c1 = countByTopping(order.board, order.t1);
      const c2 = countByTopping(order.board, order.t2);
      const t1Name = TOPPINGS[order.t1].name;
      const t2Name = TOPPINGS[order.t2].name;
      if (c1 === order.n1 && c2 === order.n2) {
        return {
          ok: true,
          exact: true,
          praise: '完美双拼！' + order.n1 + '/' + order.targetD + ' + ' + order.n2 + '/' + order.targetD + ' = ' + order.targetTotal + '/' + order.targetD + '！',
        };
      }
      return {
        ok: false,
        hint: '需要 ' + order.n1 + ' 块' + t1Name + '（已放 ' + c1 + ' 块）和 ' + order.n2 + ' 块' + t2Name + '（已放 ' + c2 + ' 块），一共 ' + order.targetTotal + '/' + order.targetD + '！',
      };
    }

    if (order.mode === 'sub') {
      if (!order.board.sliced || order.board.slices !== order.targetD) {
        return {
          ok: false,
          hint: order.fromWhole
            ? '一整张 1 可以看成 ' + order.targetD + '/' + order.targetD + '！先用「' + order.targetD + ' 等分」切开它。'
            : '先用「' + order.targetD + ' 等分」切开，再从 ' + order.startN + ' 块中切走 ' + order.cutN + ' 块！',
        };
      }
      const remain = countSelected(order.board);
      if (remain === order.remainN) {
        const eq = order.fromWhole
          ? '1 - ' + order.cutN + '/' + order.targetD + ' = ' + order.targetD + '/' + order.targetD + ' - ' + order.cutN + '/' + order.targetD + ' = ' + order.remainN + '/' + order.targetD
          : order.startN + '/' + order.targetD + ' - ' + order.cutN + '/' + order.targetD + ' = ' + order.remainN + '/' + order.targetD;
        return { ok: true, exact: true, praise: '算得太准了！' + eq + '！' };
      }
      return {
        ok: false,
        hint: '原本有 ' + order.startN + ' 块，切走 ' + order.cutN + ' 块后，盘子里应该剩下 ' + order.remainN + ' 块（现在剩 ' + remain + ' 块）！',
      };
    }

    return { ok: false, hint: '再检查一下订单要求哦！' };
  }

  const def = {
    init: function (seed, tools) {
      const shiftId = 1;
      const meta = SHIFT_META[shiftId];
      const order = createOrder(shiftId, 0, tools);
      return {
        shiftId: shiftId,
        goal: meta.goalCount,
        endless: meta.endless,
        served: 0,
        score: 0,
        combo: 0,
        bestCombo: 0,
        mistakes: 0,
        hearts: 3,
        maxHearts: 3,
        orderIndex: 0,
        order: order,
        feedback: null,
        lastEvent: null,
        paused: false,
      };
    },

    status: function (S) {
      if (S.endless) {
        return S.hearts <= 0 ? 'lost' : 'playing';
      }
      return S.served >= S.goal ? 'won' : 'playing';
    },

    progress: function (S) {
      if (S.endless) return Math.min(1, S.served / 15);
      return S.goal > 0 ? S.served / S.goal : 0;
    },

    phase: function (S) {
      return 'shift-' + S.shiftId;
    },

    actions: function (S) {
      const acts = [];
      for (const id of [1, 2, 3, 4]) {
        acts.push({ id: 'shift:' + id, kind: 'shift', shiftId: id });
      }
      if (!S.order) return acts;

      for (const k of KNIVES) {
        acts.push({ id: 'slice:' + k, kind: 'slice', slices: k });
      }

      if (S.order.mode === 'compare') {
        acts.push({ id: 'focus:A', kind: 'focus', side: 'A' });
        acts.push({ id: 'focus:B', kind: 'focus', side: 'B' });
        acts.push({ id: 'choose:A', kind: 'choose', side: 'A' });
        acts.push({ id: 'choose:B', kind: 'choose', side: 'B' });
        for (let i = 0; i < S.order.boardA.slices; i++) {
          acts.push({ id: 'wedge:A:' + i, kind: 'wedge', side: 'A', index: i });
        }
        for (let i = 0; i < S.order.boardB.slices; i++) {
          acts.push({ id: 'wedge:B:' + i, kind: 'wedge', side: 'B', index: i });
        }
      } else {
        for (let i = 0; i < S.order.board.slices; i++) {
          acts.push({ id: 'wedge:main:' + i, kind: 'wedge', side: 'main', index: i });
        }
      }

      if (S.order.mode === 'add') {
        acts.push({ id: 'topping:' + S.order.t1, kind: 'topping', topping: S.order.t1 });
        acts.push({ id: 'topping:' + S.order.t2, kind: 'topping', topping: S.order.t2 });
      }

      acts.push({ id: 'clear', kind: 'clear' });
      acts.push({ id: 'serve', kind: 'serve' });
      return acts;
    },

    apply: function (S, act, tools) {
      S.lastEvent = null;

      if (act.kind === 'shift') {
        const meta = SHIFT_META[act.shiftId] || SHIFT_META[1];
        S.shiftId = meta.id;
        S.goal = meta.goalCount;
        S.endless = meta.endless;
        S.served = 0;
        S.score = 0;
        S.combo = 0;
        S.bestCombo = 0;
        S.mistakes = 0;
        S.hearts = S.maxHearts;
        S.orderIndex = 0;
        S.order = createOrder(S.shiftId, 0, tools);
        S.feedback = null;
        S.lastEvent = { type: 'shift', shiftId: S.shiftId };
        tools.log('进入 ' + meta.title, 'info');
        return;
      }

      const ord = S.order;
      if (!ord) return;

      if (act.kind === 'focus' && ord.mode === 'compare') {
        ord.activeSide = act.side;
        S.lastEvent = { type: 'focus', side: act.side };
        return;
      }

      if (act.kind === 'choose' && ord.mode === 'compare') {
        ord.chosenSide = act.side;
        S.feedback = null;
        S.lastEvent = { type: 'choose', side: act.side };
        return;
      }

      if (act.kind === 'topping' && ord.mode === 'add') {
        ord.activeTopping = act.topping;
        S.lastEvent = { type: 'topping', topping: act.topping };
        return;
      }

      if (act.kind === 'slice') {
        const d = act.slices;
        S.feedback = null;
        if (ord.mode === 'compare') {
          const targetBoardKey = ord.activeSide === 'B' ? 'boardB' : 'boardA';
          const top = ord.activeSide === 'B' ? ord.b.topping : ord.a.topping;
          ord[targetBoardKey] = makeBoard(d, 0, top);
          ord[targetBoardKey].sliced = true;
          S.lastEvent = { type: 'slice', side: ord.activeSide, slices: d };
          return;
        }
        if (ord.mode === 'sub') {
          const initialFill = ord.fromWhole ? d : Math.min(d, ord.startN);
          ord.board = makeBoard(d, initialFill, ord.topping);
          ord.board.sliced = true;
          S.lastEvent = { type: 'slice', side: 'main', slices: d };
          return;
        }
        ord.board = makeBoard(d, 0, ord.mode === 'add' ? ord.activeTopping : ord.topping);
        ord.board.sliced = true;
        S.lastEvent = { type: 'slice', side: 'main', slices: d };
        return;
      }

      if (act.kind === 'wedge') {
        S.feedback = null;
        if (ord.mode === 'compare') {
          const board = act.side === 'B' ? ord.boardB : ord.boardA;
          const top = act.side === 'B' ? ord.b.topping : ord.a.topping;
          ord.activeSide = act.side;
          if (!board.sliced) return;
          const w = board.wedges[act.index];
          if (!w) return;
          w.selected = !w.selected;
          w.topping = w.selected ? top : null;
          S.lastEvent = { type: 'wedge', side: act.side, index: act.index, selected: w.selected };
          return;
        }

        const board = ord.board;
        if (!board.sliced) return;
        const w = board.wedges[act.index];
        if (!w) return;

        if (ord.mode === 'add') {
          if (w.selected && w.topping === ord.activeTopping) {
            w.selected = false;
            w.topping = null;
          } else {
            w.selected = true;
            w.topping = ord.activeTopping;
          }
          S.lastEvent = { type: 'wedge', side: 'main', index: act.index, selected: w.selected };
          return;
        }

        w.selected = !w.selected;
        w.topping = w.selected ? ord.topping : null;
        S.lastEvent = { type: 'wedge', side: 'main', index: act.index, selected: w.selected };
        return;
      }

      if (act.kind === 'clear') {
        S.feedback = null;
        if (ord.mode === 'compare') {
          const board = ord.activeSide === 'B' ? ord.boardB : ord.boardA;
          board.wedges.forEach(function (w) { w.selected = false; w.topping = null; });
        } else if (ord.mode === 'sub' && ord.board.sliced) {
          const initialFill = ord.fromWhole ? ord.board.slices : Math.min(ord.board.slices, ord.startN);
          ord.board = makeBoard(ord.board.slices, initialFill, ord.topping);
        } else {
          ord.board.wedges.forEach(function (w) { w.selected = false; w.topping = null; });
        }
        S.lastEvent = { type: 'clear' };
        return;
      }

      if (act.kind === 'serve') {
        const res = evaluateOrder(ord);
        if (res.ok) {
          S.combo += 1;
          if (S.combo > S.bestCombo) S.bestCombo = S.combo;
          const pts = 100 + Math.min(5, S.combo - 1) * 25;
          S.score += pts;
          S.served += 1;
          S.feedback = { type: 'ok', text: res.praise, pts: pts };
          S.lastEvent = { type: 'serve-ok', pts: pts, combo: S.combo, praise: res.praise };
          tools.log('出餐成功 +' + pts + '分', 'ok');

          const prog = loadProgress();
          if (S.score > prog.bestScore) prog.bestScore = S.score;
          if (S.endless) {
            if (S.score > prog.endlessBest) prog.endlessBest = S.score;
          } else if (S.served >= S.goal) {
            const earnedStars = S.mistakes === 0 ? 3 : S.mistakes <= 2 ? 2 : 1;
            const prevStars = prog.stars[S.shiftId] || 0;
            if (earnedStars > prevStars) prog.stars[S.shiftId] = earnedStars;
          }
          saveProgress(prog);

          if (S.endless || S.served < S.goal) {
            S.orderIndex += 1;
            S.order = createOrder(S.shiftId, S.orderIndex, tools);
          }
        } else {
          S.combo = 0;
          S.mistakes += 1;
          if (S.endless) {
            S.hearts = Math.max(0, S.hearts - 1);
          }
          S.feedback = { type: 'err', text: res.hint };
          S.lastEvent = { type: 'serve-err', hint: res.hint };
          tools.log('出餐有误：' + res.hint, 'err');
        }
      }
    },
  };

  global.FractionPizzaRules = {
    def: def,
    KNIVES: KNIVES,
    TOPPINGS: TOPPINGS,
    SHIFT_META: SHIFT_META,
    loadProgress: loadProgress,
    saveProgress: saveProgress,
    countSelected: countSelected,
    countByTopping: countByTopping,
  };
})(window);
