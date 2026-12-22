// 《分数披萨店》SVG 交互场景与动效渲染层
(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function fracHtml(n, d) {
    return '<span class="frac"><span class="num">' + n + '</span><span class="den">' + d + '</span></span>';
  }

  function formatSayHtml(text) {
    return String(text).replace(/(\d+)\/(\d+)/g, function (_, n, d) {
      return fracHtml(n, d);
    });
  }

  function customerSvg(cust, mood) {
    const happy = mood === 'happy';
    const oops = mood === 'oops';
    const eyeY = 46;
    const mouth = happy
      ? '<path d="M 41 60 Q 50 70 59 60" fill="none" stroke="#4a2c1d" stroke-width="3.2" stroke-linecap="round"/>'
      : oops
        ? '<circle cx="50" cy="63" r="4.5" fill="#4a2c1d"/>'
        : '<path d="M 43 61 Q 50 66 57 61" fill="none" stroke="#4a2c1d" stroke-width="2.8" stroke-linecap="round"/>';

    const ears = cust.id === 'bunny'
      ? '<ellipse cx="34" cy="18" rx="7" ry="18" fill="' + cust.color + '" stroke="#5c3a21" stroke-width="2.5"/><ellipse cx="66" cy="18" rx="7" ry="18" fill="' + cust.color + '" stroke="#5c3a21" stroke-width="2.5"/><ellipse cx="34" cy="19" rx="3.5" ry="11" fill="#ffb6c1"/><ellipse cx="66" cy="19" rx="3.5" ry="11" fill="#ffb6c1"/>'
      : cust.id === 'cat' || cust.id === 'fox'
        ? '<polygon points="22,36 30,12 44,28" fill="' + cust.color + '" stroke="#5c3a21" stroke-width="2.5"/><polygon points="78,36 70,12 56,28" fill="' + cust.color + '" stroke="#5c3a21" stroke-width="2.5"/>'
        : '<circle cx="26" cy="26" r="11" fill="' + (cust.id === 'panda' ? '#2c2c2c' : cust.color) + '" stroke="#5c3a21" stroke-width="2.5"/><circle cx="74" cy="26" r="11" fill="' + (cust.id === 'panda' ? '#2c2c2c' : cust.color) + '" stroke="#5c3a21" stroke-width="2.5"/>';

    const eyes = happy
      ? '<path d="M 33 47 Q 38 41 43 47" fill="none" stroke="#3b2216" stroke-width="3" stroke-linecap="round"/><path d="M 57 47 Q 62 41 67 47" fill="none" stroke="#3b2216" stroke-width="3" stroke-linecap="round"/>'
      : '<circle cx="38" cy="' + eyeY + '" r="4.2" fill="#2c1d15"/><circle cx="62" cy="' + eyeY + '" r="4.2" fill="#2c1d15"/><circle cx="39.5" cy="' + (eyeY - 1.5) + '" r="1.4" fill="#fff"/><circle cx="63.5" cy="' + (eyeY - 1.5) + '" r="1.4" fill="#fff"/>';

    const pandaPatches = cust.id === 'panda'
      ? '<ellipse cx="38" cy="47" rx="8" ry="6.5" fill="#2c2c2c" opacity="0.88"/><ellipse cx="62" cy="47" rx="8" ry="6.5" fill="#2c2c2c" opacity="0.88"/>'
      : '';

    return '<svg class="cust-svg ' + (happy ? 'mood-happy' : oops ? 'mood-oops' : '') + '" viewBox="0 0 100 92" aria-hidden="true">' +
      ears +
      '<circle cx="50" cy="52" r="30" fill="' + cust.color + '" stroke="#5c3a21" stroke-width="2.8"/>' +
      '<path d="M 31 27 Q 50 14 69 27 Z" fill="' + cust.hat + '" stroke="#5c3a21" stroke-width="2.2"/>' +
      '<circle cx="50" cy="17" r="4.5" fill="#fff4d6" stroke="#5c3a21" stroke-width="2"/>' +
      pandaPatches +
      '<circle cx="30" cy="56" r="5" fill="' + cust.cheek + '" opacity="0.7"/>' +
      '<circle cx="70" cy="56" r="5" fill="' + cust.cheek + '" opacity="0.7"/>' +
      eyes +
      '<ellipse cx="50" cy="54" rx="4" ry="2.8" fill="#5c3a21"/>' +
      mouth +
      '</svg>';
  }

  function polar(cx, cy, r, angleRad) {
    return {
      x: cx + r * Math.cos(angleRad),
      y: cy + r * Math.sin(angleRad),
    };
  }

  function wedgePath(cx, cy, r, a0, a1) {
    const p0 = polar(cx, cy, r, a0);
    const p1 = polar(cx, cy, r, a1);
    const largeArc = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M ' + cx.toFixed(2) + ' ' + cy.toFixed(2) +
      ' L ' + p0.x.toFixed(2) + ' ' + p0.y.toFixed(2) +
      ' A ' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 ' + largeArc + ' 1 ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2) + ' Z';
  }

  function toppingDecorSvg(cx, cy, r, a0, a1, toppingId) {
    const mid = (a0 + a1) / 2;
    const span = a1 - a0;
    const p1 = polar(cx, cy, r * 0.44, mid);
    const p2 = polar(cx, cy, r * 0.68, mid - span * 0.2);
    const p3 = polar(cx, cy, r * 0.68, mid + span * 0.2);
    const pts = span >= Math.PI / 2.2 ? [p1, p2, p3] : [p1, polar(cx, cy, r * 0.69, mid)];

    let out = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (toppingId === 'pepperoni') {
        out += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="8.5" fill="#d94436" stroke="#992319" stroke-width="1.6"/>' +
          '<circle cx="' + (p.x - 2).toFixed(1) + '" cy="' + (p.y - 2).toFixed(1) + '" r="1.6" fill="#ff9f87"/>' +
          '<circle cx="' + (p.x + 2.5).toFixed(1) + '" cy="' + (p.y + 1.5).toFixed(1) + '" r="1.4" fill="#ff9f87"/>';
      } else if (toppingId === 'cheese') {
        out += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="7.5" fill="#fff099" stroke="#e5a928" stroke-width="1.5"/>' +
          '<circle cx="' + (p.x + 1.5).toFixed(1) + '" cy="' + (p.y - 1).toFixed(1) + '" r="2.2" fill="#ffd24c"/>';
      } else if (toppingId === 'mushroom') {
        out += '<g transform="translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')">' +
          '<path d="M -8 1 Q 0 -10 8 1 Z" fill="#cbb08f" stroke="#7d5f42" stroke-width="1.5"/>' +
          '<rect x="-3" y="1" width="6" height="6" rx="2" fill="#efe2ce" stroke="#7d5f42" stroke-width="1.3"/>' +
          '</g>';
      } else if (toppingId === 'corn') {
        out += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.6" fill="#ffe042" stroke="#d99a14" stroke-width="1.3"/>' +
          '<circle cx="' + (p.x + 6).toFixed(1) + '" cy="' + (p.y + 3).toFixed(1) + '" r="4" fill="#ffd22e" stroke="#d99a14" stroke-width="1.2"/>' +
          '<circle cx="' + (p.x - 5).toFixed(1) + '" cy="' + (p.y + 4).toFixed(1) + '" r="3.8" fill="#ffe96b" stroke="#d99a14" stroke-width="1.2"/>';
      } else if (toppingId === 'basil') {
        out += '<ellipse cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" rx="8" ry="4.5" transform="rotate(' + ((mid * 180 / Math.PI) + 25).toFixed(0) + ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')" fill="#4ca657" stroke="#26632e" stroke-width="1.4"/>';
      }
    }
    return out;
  }

  function pizzaBoardSvg(opts) {
    const board = opts.board;
    const side = opts.side || 'main';
    const defaultTopping = opts.defaultTopping || 'pepperoni';
    const mode = opts.mode || 'basic';
    const size = opts.size || 240;
    const cx = 120;
    const cy = 120;
    const outerR = 100;
    const sauceR = 86;
    const cheeseR = 81;

    let inner = '';
    // Wooden peel base
    inner += '<circle cx="' + cx + '" cy="' + cy + '" r="112" fill="#e6be8a" stroke="#b5834b" stroke-width="4"/>';
    inner += '<circle cx="' + cx + '" cy="' + cy + '" r="106" fill="#f2d2a4" stroke="#d4a46a" stroke-width="1.5" stroke-dasharray="6 5"/>';

    if (!board.sliced) {
      // Whole unsliced pizza
      inner += '<g class="whole-pizza">';
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="' + outerR + '" fill="#d98b38" stroke="#a65c1b" stroke-width="3"/>';
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="' + sauceR + '" fill="#d94a34"/>';
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="' + cheeseR + '" fill="#ffda66"/>';
      // Decorative toppings on whole pizza
      for (let i = 0; i < 6; i++) {
        const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        const a1 = a0 + (Math.PI * 2) / 6;
        inner += toppingDecorSvg(cx, cy, cheeseR, a0, a1, defaultTopping);
      }
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="34" fill="rgba(255,250,238,0.88)" stroke="#e07a38" stroke-width="2" stroke-dasharray="4 3"/>';
      inner += '<text x="' + cx + '" y="' + (cy - 3) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#9e3d14">整张 1</text>';
      inner += '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#b85b22">请先切片</text>';
      inner += '</g>';
    } else {
      const d = board.slices;
      const step = (Math.PI * 2) / d;
      for (let i = 0; i < d; i++) {
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        const mid = (a0 + a1) / 2;
        const w = board.wedges[i];
        const sel = !!(w && w.selected);
        const topId = (w && w.topping) || defaultTopping;

        // In sub mode: selected = still on board; unselected = cut away (ghost)
        // In basic/add/compare: selected = lifted & chosen for customer plate
        const isSub = mode === 'sub';
        const popDist = isSub ? (sel ? 0 : 10) : (sel ? 8 : 0);
        const dx = Math.cos(mid) * popDist;
        const dy = Math.sin(mid) * popDist;
        const cls = 'pizza-wedge ' + (sel ? 'is-selected' : 'is-unselected') + (isSub ? ' is-sub-mode' : '');

        inner += '<g class="' + cls + '" data-wedge-side="' + side + '" data-wedge-idx="' + i + '" role="button" tabindex="0" aria-label="第 ' + (i + 1) + ' 块，共 ' + d + ' 等分" transform="translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')">';
        if (isSub && !sel) {
          // Cut-away ghost slot
          inner += '<path d="' + wedgePath(cx, cy, outerR, a0, a1) + '" fill="rgba(255,255,255,0.45)" stroke="#c7955b" stroke-width="2" stroke-dasharray="5 4"/>';
          const gp = polar(cx, cy, outerR * 0.56, mid);
          inner += '<text x="' + gp.x.toFixed(1) + '" y="' + (gp.y + 4).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#a86d3b">已切走</text>';
        } else {
          // Crust, sauce, cheese
          inner += '<path d="' + wedgePath(cx, cy, outerR, a0, a1) + '" fill="' + (sel ? '#e08e35' : '#d99a52') + '" stroke="' + (sel ? '#8f470c' : '#a86b2c') + '" stroke-width="' + (sel ? '2.8' : '2') + '"/>';
          inner += '<path d="' + wedgePath(cx, cy, sauceR, a0, a1) + '" fill="' + (sel ? '#d94530' : '#df6c55') + '"/>';
          inner += '<path d="' + wedgePath(cx, cy, cheeseR, a0, a1) + '" fill="' + (sel ? '#ffdf6b' : '#f7e5a8') + '"/>';
          inner += toppingDecorSvg(cx, cy, cheeseR, a0, a1, topId);
          if (sel && !isSub) {
            // Golden selection glow ring on edge
            inner += '<path d="' + wedgePath(cx, cy, outerR, a0, a1) + '" fill="rgba(255,215,64,0.16)" stroke="#ff9800" stroke-width="3.2"/>';
            const bp = polar(cx, cy, outerR * 0.82, mid);
            inner += '<circle cx="' + bp.x.toFixed(1) + '" cy="' + bp.y.toFixed(1) + '" r="10" fill="#2e9e4f" stroke="#fff" stroke-width="2"/>';
            inner += '<text x="' + bp.x.toFixed(1) + '" y="' + (bp.y + 4).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">✓</text>';
          }
        }
        inner += '</g>';
      }
      // Crisp center pin
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="#fff4d6" stroke="#a65c1b" stroke-width="2" pointer-events="none"/>';
    }

    return '<svg class="pizza-svg" width="' + size + '" height="' + size + '" viewBox="0 0 240 240">' + inner + '</svg>';
  }

  function platePreviewSvg(board, defaultTopping) {
    const cx = 64;
    const cy = 64;
    const r = 46;
    let inner = '<circle cx="' + cx + '" cy="' + cy + '" r="58" fill="#fffdf9" stroke="#d8cfc0" stroke-width="3"/>';
    inner += '<circle cx="' + cx + '" cy="' + cy + '" r="49" fill="none" stroke="#efe6d8" stroke-width="2"/>';

    if (board.sliced) {
      const d = board.slices;
      const step = (Math.PI * 2) / d;
      for (let i = 0; i < d; i++) {
        const w = board.wedges[i];
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        if (w && w.selected) {
          inner += '<path d="' + wedgePath(cx, cy, r, a0, a1) + '" fill="#e08e35" stroke="#8f470c" stroke-width="1.6"/>';
          inner += '<path d="' + wedgePath(cx, cy, r * 0.84, a0, a1) + '" fill="#d94530"/>';
          inner += '<path d="' + wedgePath(cx, cy, r * 0.78, a0, a1) + '" fill="#ffdf6b"/>';
          const p = polar(cx, cy, r * 0.48, (a0 + a1) / 2);
          const col = (global.FractionPizzaRules.TOPPINGS[w.topping || defaultTopping] || {}).color || '#d9483b';
          inner += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="5" fill="' + col + '" stroke="#7a3e1d" stroke-width="1"/>';
        } else {
          inner += '<path d="' + wedgePath(cx, cy, r, a0, a1) + '" fill="none" stroke="#e8dfd0" stroke-width="1" stroke-dasharray="3 3"/>';
        }
      }
    } else {
      inner += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#a89882">空餐盘</text>';
    }

    return '<svg class="plate-svg" viewBox="0 0 128 128" aria-hidden="true">' + inner + '</svg>';
  }

  function spawnConfetti(container) {
    if (!container) return;
    const colors = ['#ff6b4a', '#ffd24c', '#4ca66b', '#4da3ff', '#b56bff', '#ff85b3'];
    for (let i = 0; i < 24; i++) {
      const dot = document.createElement('span');
      dot.className = 'confetti-bit';
      dot.style.left = (20 + Math.random() * 60) + '%';
      dot.style.top = (25 + Math.random() * 25) + '%';
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', ((Math.random() - 0.5) * 220).toFixed(0) + 'px');
      dot.style.setProperty('--dy', (-60 - Math.random() * 140).toFixed(0) + 'px');
      dot.style.setProperty('--rot', (Math.random() * 360).toFixed(0) + 'deg');
      container.appendChild(dot);
      setTimeout(function () { dot.remove(); }, 850);
    }
  }

  function spawnFloatPop(container, text, kind) {
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'float-pop ' + (kind || 'ok');
    el.textContent = text;
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 1050);
  }

  global.FractionPizzaScene = {
    fracHtml: fracHtml,
    formatSayHtml: formatSayHtml,
    customerSvg: customerSvg,
    pizzaBoardSvg: pizzaBoardSvg,
    platePreviewSvg: platePreviewSvg,
    spawnConfetti: spawnConfetti,
    spawnFloatPop: spawnFloatPop,
  };
})(window);
