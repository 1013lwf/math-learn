// 《分数披萨店》Game-Anything Shell 控制器（挂载 window.__GA__、状态循环与完整交互）
(function (global) {
  const Rules = global.FractionPizzaRules;
  const Scene = global.FractionPizzaScene;
  const SFX = global.FractionPizzaSFX;

  // Create genuine Game-Anything kernel and expose window.__GA__
  const kernel = global.GAKernel(Rules.def);
  global.__GA__ = kernel.api;
  kernel.api.reset({ seed: Date.now() & 0xffff });

  const ui = {
    ready: document.getElementById('ready'),
    stage: document.getElementById('stage'),
    pauseMenu: document.getElementById('pause-menu'),
    endModal: document.getElementById('end'),
    fxLayer: document.getElementById('fx-layer'),
    shiftGrid: document.getElementById('shift-grid'),
    hudShift: document.getElementById('hud-shift'),
    hudProgress: document.getElementById('hud-progress'),
    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    btnMute: document.getElementById('btn-mute'),
    btnPause: document.getElementById('btn-pause'),
    customerArea: document.getElementById('customer-area'),
    workspace: document.getElementById('workspace'),
    knifeBar: document.getElementById('knife-bar'),
    feedbackBar: document.getElementById('feedback-bar'),
    btnClear: document.getElementById('btn-clear'),
    btnServe: document.getElementById('btn-serve'),
    btnStart: document.getElementById('btn-start'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseReplay: document.getElementById('btn-pause-replay'),
    btnPauseHome: document.getElementById('btn-pause-home'),
    endTitle: document.getElementById('end-title'),
    endStars: document.getElementById('end-stars'),
    endSummary: document.getElementById('end-summary'),
    btnEndNext: document.getElementById('btn-end-next'),
    btnEndReplay: document.getElementById('btn-end-replay'),
    btnEndHome: document.getElementById('btn-end-home'),
  };

  let screen = 'ready'; // 'ready' | 'playing' | 'paused' | 'ended'
  let selectedShift = 1;
  let customerMood = 'idle';
  let moodTimer = null;

  function setMood(mood, ms) {
    customerMood = mood;
    if (moodTimer) clearTimeout(moodTimer);
    if (ms) {
      moodTimer = setTimeout(function () {
        customerMood = 'idle';
        if (screen === 'playing') renderGame();
      }, ms);
    }
  }

  function starsText(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '⭐' : '☆';
    return s;
  }

  function renderMuteBtn() {
    const m = SFX.isMuted();
    ui.btnMute.textContent = m ? '🔇' : '🔊';
    ui.btnMute.setAttribute('aria-label', m ? '取消静音' : '静音');
  }

  function renderReady() {
    const prog = Rules.loadProgress();
    const shifts = [1, 2, 3, 4];
    ui.shiftGrid.innerHTML = shifts.map(function (id) {
      const meta = Rules.SHIFT_META[id];
      const active = selectedShift === id ? ' is-active' : '';
      const badge = meta.endless
        ? '<span class="shift-badge endless">最高 ' + prog.endlessBest + ' 分</span>'
        : '<span class="shift-badge">' + starsText(prog.stars[id] || 0) + '</span>';
      return '<button type="button" class="shift-card' + active + '" data-pick-shift="' + id + '">' +
        '<div class="shift-top"><span class="shift-name">' + meta.short + '</span>' + badge + '</div>' +
        '<div class="shift-title">' + meta.title.replace(/^[^·]+·\s*/, '') + '</div>' +
        '<div class="shift-desc">' + meta.subtitle + '</div>' +
      '</button>';
    }).join('');

    ui.shiftGrid.querySelectorAll('[data-pick-shift]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        SFX.click();
        selectedShift = Number(btn.getAttribute('data-pick-shift')) || 1;
        renderReady();
      });
    });
  }

  function showScreen(next) {
    screen = next;
    ui.ready.hidden = next !== 'ready';
    ui.stage.hidden = next === 'ready';
    ui.pauseMenu.hidden = next !== 'paused';
    ui.endModal.hidden = next !== 'ended';
    if (next === 'ready') renderReady();
    if (next === 'playing') renderGame();
    if (next === 'ended') renderEnd();
  }

  function startShift(shiftId) {
    selectedShift = shiftId;
    kernel.api.reset({ seed: (Date.now() + shiftId * 97) & 0xffff });
    kernel.api.step('shift:' + shiftId);
    setMood('idle');
    showScreen('playing');
  }

  function renderHud(S) {
    const meta = Rules.SHIFT_META[S.shiftId] || Rules.SHIFT_META[1];
    ui.hudShift.textContent = meta.short;
    if (S.endless) {
      let hearts = '';
      for (let i = 0; i < S.maxHearts; i++) hearts += i < S.hearts ? '❤️' : '🤍';
      ui.hudProgress.textContent = hearts + ' · ' + S.served + ' 单';
    } else {
      ui.hudProgress.textContent = '顾客 ' + Math.min(S.served + 1, S.goal) + '/' + S.goal;
    }
    ui.hudScore.textContent = S.score + ' 分';
    ui.hudCombo.textContent = S.combo >= 2 ? '🔥 连击 x' + S.combo : '连击 x' + S.combo;
    ui.hudCombo.classList.toggle('is-hot', S.combo >= 2);
  }

  function renderCustomer(S) {
    const ord = S.order;
    if (!ord) return;
    let badgeHtml = '';
    if (ord.mode === 'basic') {
      const top = Rules.TOPPINGS[ord.topping];
      badgeHtml = '<span class="order-chip">目标：' + Scene.fracHtml(ord.targetN, ord.targetD) + ' ' + top.icon + top.name + '</span>';
    } else if (ord.mode === 'compare') {
      badgeHtml = '<span class="order-chip cmp">比大小：' + Scene.fracHtml(ord.a.n, ord.a.d) + ' vs ' + Scene.fracHtml(ord.b.n, ord.b.d) + ' · 选【' + (ord.want === 'bigger' ? '更大' : '更小') + '】</span>';
    } else if (ord.mode === 'add') {
      const t1 = Rules.TOPPINGS[ord.t1];
      const t2 = Rules.TOPPINGS[ord.t2];
      badgeHtml = '<span class="order-chip add">' + Scene.fracHtml(ord.n1, ord.targetD) + t1.icon + ' + ' + Scene.fracHtml(ord.n2, ord.targetD) + t2.icon + ' = ?</span>';
    } else if (ord.mode === 'sub') {
      const leftExpr = ord.fromWhole ? '<b>1</b>' : Scene.fracHtml(ord.startN, ord.targetD);
      badgeHtml = '<span class="order-chip sub">' + leftExpr + ' − ' + Scene.fracHtml(ord.cutN, ord.targetD) + ' = 剩下的</span>';
    }

    ui.customerArea.innerHTML =
      '<div class="cust-avatar">' + Scene.customerSvg(ord.customer, customerMood) + '<div class="cust-name">' + ord.customer.name + '</div></div>' +
      '<div class="speech-bubble">' +
        '<div class="speech-text">' + Scene.formatSayHtml(ord.say) + '</div>' +
        '<div class="order-badges">' + badgeHtml + '</div>' +
      '</div>';
  }

  function renderWorkspace(S) {
    const ord = S.order;
    if (!ord) return;

    if (ord.mode === 'compare') {
      const selA = Rules.countSelected(ord.boardA);
      const selB = Rules.countSelected(ord.boardB);
      const aDone = ord.boardA.sliced && ord.boardA.slices === ord.a.d && selA === ord.a.n;
      const bDone = ord.boardB.sliced && ord.boardB.slices === ord.b.d && selB === ord.b.n;

      ui.workspace.className = 'workspace mode-compare';
      ui.workspace.innerHTML =
        '<div class="cmp-card' + (ord.activeSide === 'A' ? ' is-focused' : '') + (ord.chosenSide === 'A' ? ' is-chosen' : '') + '" data-focus-side="A">' +
          '<div class="cmp-head"><span class="cmp-tag">左盘 A</span><span class="cmp-target">切出 ' + Scene.fracHtml(ord.a.n, ord.a.d) + (aDone ? ' ✅' : '') + '</span></div>' +
          '<div class="pizza-wrap">' + Scene.pizzaBoardSvg({ board: ord.boardA, side: 'A', defaultTopping: ord.a.topping, mode: 'compare', size: 196 }) + '</div>' +
          '<div class="cmp-foot">' +
            '<span class="live-frac">' + (ord.boardA.sliced ? '已选 ' + Scene.fracHtml(selA, ord.boardA.slices) : '点击后选切片刀') + '</span>' +
            '<button type="button" class="pick-side-btn' + (ord.chosenSide === 'A' ? ' is-picked' : '') + '" data-choose-side="A">' + (ord.chosenSide === 'A' ? '✓ 已选端出 A' : '选左盘 A') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="cmp-vs">VS</div>' +
        '<div class="cmp-card' + (ord.activeSide === 'B' ? ' is-focused' : '') + (ord.chosenSide === 'B' ? ' is-chosen' : '') + '" data-focus-side="B">' +
          '<div class="cmp-head"><span class="cmp-tag">右盘 B</span><span class="cmp-target">切出 ' + Scene.fracHtml(ord.b.n, ord.b.d) + (bDone ? ' ✅' : '') + '</span></div>' +
          '<div class="pizza-wrap">' + Scene.pizzaBoardSvg({ board: ord.boardB, side: 'B', defaultTopping: ord.b.topping, mode: 'compare', size: 196 }) + '</div>' +
          '<div class="cmp-foot">' +
            '<span class="live-frac">' + (ord.boardB.sliced ? '已选 ' + Scene.fracHtml(selB, ord.boardB.slices) : '点击后选切片刀') + '</span>' +
            '<button type="button" class="pick-side-btn' + (ord.chosenSide === 'B' ? ' is-picked' : '') + '" data-choose-side="B">' + (ord.chosenSide === 'B' ? '✓ 已选端出 B' : '选右盘 B') + '</button>' +
          '</div>' +
        '</div>';

      ui.workspace.querySelectorAll('[data-focus-side]').forEach(function (card) {
        card.addEventListener('click', function (e) {
          if (e.target.closest('[data-choose-side]') || e.target.closest('[data-wedge-side]')) return;
          const side = card.getAttribute('data-focus-side');
          if (ord.activeSide !== side) {
            SFX.click();
            kernel.api.step('focus:' + side);
          }
        });
      });

      ui.workspace.querySelectorAll('[data-choose-side]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          SFX.click();
          kernel.api.step('choose:' + btn.getAttribute('data-choose-side'));
        });
      });
    } else {
      const selCount = Rules.countSelected(ord.board);
      let extraTools = '';
      if (ord.mode === 'add') {
        const t1 = Rules.TOPPINGS[ord.t1];
        const t2 = Rules.TOPPINGS[ord.t2];
        const c1 = Rules.countByTopping(ord.board, ord.t1);
        const c2 = Rules.countByTopping(ord.board, ord.t2);
        extraTools =
          '<div class="topping-picker">' +
            '<span class="tool-label">配料画笔：</span>' +
            '<button type="button" class="top-btn' + (ord.activeTopping === ord.t1 ? ' is-active' : '') + '" data-pick-topping="' + ord.t1 + '">' + t1.icon + ' ' + t1.name + ' (' + c1 + '/' + ord.n1 + ')</button>' +
            '<button type="button" class="top-btn' + (ord.activeTopping === ord.t2 ? ' is-active' : '') + '" data-pick-topping="' + ord.t2 + '">' + t2.icon + ' ' + t2.name + ' (' + c2 + '/' + ord.n2 + ')</button>' +
          '</div>';
      } else if (ord.mode === 'sub') {
        const cutSoFar = ord.board.sliced ? Math.max(0, ord.startN - selCount) : 0;
        extraTools =
          '<div class="sub-guide">🔪 切开后，直接点击披萨块把要减去的 <b>' + ord.cutN + ' 块</b> 切走！（已切走 ' + cutSoFar + ' 块）</div>';
      }

      const plateLabel = ord.board.sliced
        ? (ord.mode === 'sub' ? '盘中剩下：' : '已装盘：') + Scene.fracHtml(selCount, ord.board.slices)
        : '等待切片…';

      ui.workspace.className = 'workspace mode-single';
      ui.workspace.innerHTML =
        extraTools +
        '<div class="single-stage">' +
          '<div class="board-col">' +
            '<div class="pizza-wrap">' + Scene.pizzaBoardSvg({
              board: ord.board,
              side: 'main',
              defaultTopping: ord.mode === 'add' ? ord.activeTopping : ord.topping,
              mode: ord.mode,
              size: 236,
            }) + '</div>' +
            '<div class="board-tip">' + (ord.board.sliced ? (ord.mode === 'sub' ? '点击披萨块切走 / 放回' : '点击披萨块装盘 / 放回') : '👇 先在下方选一把等分切片刀') + '</div>' +
          '</div>' +
          '<div class="plate-col">' +
            '<div class="plate-card">' +
              '<div class="plate-title">🍽️ 顾客餐盘</div>' +
              Scene.platePreviewSvg(ord.board, ord.mode === 'add' ? ord.activeTopping : ord.topping) +
              '<div class="plate-frac">' + plateLabel + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      ui.workspace.querySelectorAll('[data-pick-topping]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          SFX.click();
          kernel.api.step('topping:' + btn.getAttribute('data-pick-topping'));
        });
      });
    }

    // Bind interactive wedge clicks/keyboard
    ui.workspace.querySelectorAll('[data-wedge-side]').forEach(function (el) {
      function toggleWedge() {
        const side = el.getAttribute('data-wedge-side');
        const idx = el.getAttribute('data-wedge-idx');
        kernel.api.step('wedge:' + side + ':' + idx);
      }
      el.addEventListener('click', toggleWedge);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleWedge();
        }
      });
    });
  }

  function renderKnives(S) {
    const ord = S.order;
    if (!ord) return;
    const activeBoard = ord.mode === 'compare'
      ? (ord.activeSide === 'B' ? ord.boardB : ord.boardA)
      : ord.board;
    const label = ord.mode === 'compare' ? '🔪 切片刀（当前切 ' + (ord.activeSide === 'B' ? '右盘 B' : '左盘 A') + '）：' : '🔪 切片刀：';

    ui.knifeBar.innerHTML =
      '<span class="knife-label">' + label + '</span>' +
      '<div class="knife-list">' +
      Rules.KNIVES.map(function (k) {
        const isCurrent = activeBoard.sliced && activeBoard.slices === k;
        return '<button type="button" class="knife-btn' + (isCurrent ? ' is-active' : '') + '" data-slice="' + k + '">' + k + ' 等分</button>';
      }).join('') +
      '</div>';

    ui.knifeBar.querySelectorAll('[data-slice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        kernel.api.step('slice:' + btn.getAttribute('data-slice'));
      });
    });
  }

  function renderFeedback(S) {
    if (!S.feedback) {
      ui.feedbackBar.hidden = true;
      ui.feedbackBar.textContent = '';
      ui.feedbackBar.className = 'feedback-bar';
      return;
    }
    ui.feedbackBar.hidden = false;
    ui.feedbackBar.className = 'feedback-bar ' + (S.feedback.type === 'ok' ? 'is-ok' : 'is-err');
    ui.feedbackBar.textContent = (S.feedback.type === 'ok' ? '🎉 ' : '💡 ') + S.feedback.text;
  }

  function renderGame() {
    const S = kernel.api.state();
    renderHud(S);
    renderCustomer(S);
    renderWorkspace(S);
    renderKnives(S);
    renderFeedback(S);
  }

  function renderEnd() {
    const S = kernel.api.state();
    const st = kernel.api.status();
    const meta = Rules.SHIFT_META[S.shiftId] || Rules.SHIFT_META[1];
    if (st === 'won') {
      const earned = S.mistakes === 0 ? 3 : S.mistakes <= 2 ? 2 : 1;
      ui.endTitle.textContent = '🎉 ' + meta.short + ' 营业大成功！';
      ui.endStars.textContent = starsText(earned);
      ui.endSummary.textContent = '共出餐 ' + S.served + ' 份 · 得分 ' + S.score + ' 分 · 最高连击 x' + S.bestCombo + ' · 失误 ' + S.mistakes + ' 次';
      ui.btnEndNext.hidden = S.shiftId >= 4;
      ui.btnEndNext.textContent = S.shiftId < 3 ? '挑战第 ' + (S.shiftId + 1) + ' 关 →' : '挑战无尽营业 →';
    } else {
      const prog = Rules.loadProgress();
      ui.endTitle.textContent = '🍕 无尽营业本轮结束！';
      ui.endStars.textContent = '🏆 最高 ' + prog.endlessBest + ' 分';
      ui.endSummary.textContent = '本轮完成 ' + S.served + ' 单 · 得分 ' + S.score + ' 分 · 最高连击 x' + S.bestCombo;
      ui.btnEndNext.hidden = true;
    }
  }

  // Subscribe to Game-Anything kernel step events for audio & juicy animations
  kernel.on(function (ev) {
    if (ev !== 'step') return;
    const S = kernel.api.state();
    const e = S.lastEvent;
    if (e) {
      if (e.type === 'slice') {
        SFX.slice();
      } else if (e.type === 'wedge') {
        SFX.plop(e.selected);
      } else if (e.type === 'serve-ok') {
        SFX.serveOk(e.combo);
        setMood('happy', 900);
        Scene.spawnConfetti(ui.fxLayer);
        Scene.spawnFloatPop(ui.fxLayer, '+' + e.pts + (e.combo >= 2 ? '  连击x' + e.combo + '!' : ''), 'ok');
      } else if (e.type === 'serve-err') {
        SFX.serveErr();
        setMood('oops', 950);
        ui.workspace.classList.remove('is-shake');
        void ui.workspace.offsetWidth;
        ui.workspace.classList.add('is-shake');
      }
    }

    const st = kernel.api.status();
    if (st === 'won' || st === 'lost') {
      if (st === 'won') SFX.win();
      else SFX.lose();
      showScreen('ended');
      return;
    }
    if (screen === 'playing') renderGame();
  });

  // Wire controls
  ui.btnStart.addEventListener('click', function () {
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnMute.addEventListener('click', function () {
    SFX.toggleMute();
    renderMuteBtn();
    SFX.click();
  });

  ui.btnPause.addEventListener('click', function () {
    if (screen !== 'playing') return;
    SFX.click();
    showScreen('paused');
  });

  ui.btnResume.addEventListener('click', function () {
    SFX.click();
    showScreen('playing');
  });

  ui.btnPauseReplay.addEventListener('click', function () {
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnPauseHome.addEventListener('click', function () {
    SFX.click();
    showScreen('ready');
  });

  ui.btnClear.addEventListener('click', function () {
    SFX.click();
    kernel.api.step('clear');
  });

  ui.btnServe.addEventListener('click', function () {
    kernel.api.step('serve');
  });

  ui.btnEndNext.addEventListener('click', function () {
    SFX.click();
    startShift(Math.min(4, selectedShift + 1));
  });

  ui.btnEndReplay.addEventListener('click', function () {
    SFX.click();
    startShift(selectedShift);
  });

  ui.btnEndHome.addEventListener('click', function () {
    SFX.click();
    showScreen('ready');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (screen === 'playing') showScreen('paused');
      else if (screen === 'paused') showScreen('playing');
    }
  });

  // Expose helper for automated testing & Game-Anything inspection
  global.FractionPizzaApp = {
    startShift: startShift,
    showScreen: showScreen,
    getScreen: function () { return screen; },
  };

  renderMuteBtn();
  showScreen('ready');
})(window);
