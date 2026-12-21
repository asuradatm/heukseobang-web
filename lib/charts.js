// 흑서방사주 - SVG 차트
const HSCharts = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uid = 0;

  // Catmull-Rom → 부드러운 곡선
  function smooth(pts) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const t = 0.18;
      const c1 = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
      const c2 = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
      d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
    }
    return d;
  }

  /**
   * 곡선 그래프
   * opts: { labels[], values[], color, width, height, highlight(index), showValues, valueSuffix, bands:[{index,color}], min, max, area }
   */
  function line(opts) {
    const id = ++uid;
    const W = opts.width || 640, H = opts.height || 240;
    const padX = 40, padT = 40, padB = opts.labels2 ? 58 : 36;
    const vals = opts.values;
    const min = opts.min ?? 0, max = opts.max ?? 100;
    const n = vals.length;
    const x = i => padX + (n === 1 ? (W - 2 * padX) / 2 : i * (W - 2 * padX) / (n - 1));
    const y = v => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
    const pts = vals.map((v, i) => [x(i), y(v)]);
    const color = opts.color || '#f2c14e';
    const path = smooth(pts);
    const step = n > 1 ? (W - 2 * padX) / (n - 1) : W;
    let bands = '';
    (opts.bands || []).forEach(b => {
      const bx = Math.max(0, x(b.index) - step / 2), bw = Math.min(W, x(b.index) + step / 2) - bx;
      bands += `<rect x="${bx}" y="${padT - 26}" width="${bw}" height="${H - padT - padB + 26}" fill="${b.color}" opacity="${b.opacity ?? 0.18}" rx="6"/>`;
    });
    const area = opts.area !== false
      ? `<path d="${path} L${pts[n - 1][0]},${H - padB} L${pts[0][0]},${H - padB} Z" fill="url(#g${id})"/>` : '';
    let dots = '', labels = '', valueTxt = '';
    pts.forEach((p, i) => {
      const hi = i === opts.highlight;
      const c = opts.pointColors?.[i] || color;
      dots += hi
        ? `<circle cx="${p[0]}" cy="${p[1]}" r="12" fill="${c}" opacity=".25"/><circle cx="${p[0]}" cy="${p[1]}" r="7" fill="${c}" stroke="#fff" stroke-width="2"/>`
        : `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#0a0c1a" stroke="${c}" stroke-width="2.5"/>`;
      labels += `<text x="${p[0]}" y="${H - (opts.labels2 ? 32 : 10)}" text-anchor="middle" class="ax ${hi ? 'ax-hi' : ''}">${esc(opts.labels[i])}</text>`;
      if (opts.labels2) labels += `<text x="${p[0]}" y="${H - 10}" text-anchor="middle" class="ax2" fill="${opts.pointColors?.[i] || '#8e90ad'}">${esc(opts.labels2[i])}</text>`;
      if (opts.showValues !== false) valueTxt += `<text x="${p[0]}" y="${p[1] - 14}" text-anchor="middle" class="val" fill="${hi ? c : '#e8e6f5'}">${esc(vals[i])}${esc(opts.valueSuffix || '')}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient></defs>
      ${bands}${area}
      <path d="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
      ${dots}${valueTxt}${labels}
    </svg>`;
  }

  function radar(labels, values, opts = {}) {
    const S = opts.size || 360, c = S / 2, R = S / 2 - 56;
    const n = labels.length;
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
    const pt = (i, r) => [c + Math.cos(ang(i)) * r, c + Math.sin(ang(i)) * r];
    let grid = '';
    for (let k = 1; k <= 5; k++) {
      const r = R * k / 5;
      grid += `<polygon points="${labels.map((_, i) => pt(i, r).join(',')).join(' ')}" fill="none" stroke="#2a2f52" stroke-width="1"/>`;
    }
    labels.forEach((_, i) => { const p = pt(i, R); grid += `<line x1="${c}" y1="${c}" x2="${p[0]}" y2="${p[1]}" stroke="#2a2f52"/>`; });
    const rmin = opts.min ?? 0;
    const poly = values.map((v, i) => pt(i, R * Math.max(0.04, (Math.min(100, v) - rmin) / (100 - rmin))));
    const color = opts.color || '#d9b26f';
    let lab = '';
    labels.forEach((l, i) => {
      const p = pt(i, R + 28);
      lab += `<text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="middle" class="rl">${esc(l)}</text>
              <text x="${p[0]}" y="${p[1] + 15}" text-anchor="middle" class="rv">${esc(values[i])}</text>`;
    });
    return `<svg viewBox="0 0 ${S} ${S}" class="chart radar">
      ${grid}
      <polygon points="${poly.map(p => p.join(',')).join(' ')}" fill="${color}" fill-opacity=".28" stroke="${color}" stroke-width="2.5"/>
      ${poly.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${color}"/>`).join('')}
      ${lab}
    </svg>`;
  }

  // 반원 게이지
  function gauge(score, opts = {}) {
    const W = 260, H = 150, cx = 130, cy = 130, r = 100;
    const gmin = opts.min ?? 0;
    const v = Math.max(0, Math.min(1, (score - gmin) / (100 - gmin)));
    const a = Math.PI * (1 - v);
    const ex = cx + Math.cos(a) * r, ey = cy - Math.sin(a) * r;
    const id = ++uid;
    return `<svg viewBox="0 0 ${W} ${H}" class="chart gauge">
      <defs><linearGradient id="gg${id}"><stop offset="0" stop-color="${opts.from || '#5b8cff'}"/><stop offset="1" stop-color="${opts.to || '#b57bff'}"/></linearGradient></defs>
      <path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}" stroke="#20254a" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${ex},${ey}" stroke="url(#gg${id})" stroke-width="18" fill="none" stroke-linecap="round"/>
      <circle cx="${ex}" cy="${ey}" r="13" fill="#fff" stroke="${opts.to || '#b57bff'}" stroke-width="4"/>
      ${opts.left ? `<text x="${cx - r}" y="${cy + 20}" text-anchor="middle" class="ax">${esc(opts.left)}</text>` : ''}
      ${opts.right ? `<text x="${cx + r}" y="${cy + 20}" text-anchor="middle" class="ax">${esc(opts.right)}</text>` : ''}
    </svg>`;
  }

  // 막대 (월별)
  function bars(labels, values, opts = {}) {
    const W = opts.width || 680, H = opts.height || 220, padX = 20, padT = 30, padB = 40;
    const n = values.length, bw = (W - 2 * padX) / n;
    let out = '';
    const maxI = values.indexOf(Math.max(...values)), minI = values.indexOf(Math.min(...values));
    values.forEach((v, i) => {
      const bmin = opts.min ?? 0;
      const h = (H - padT - padB) * Math.max(0.04, (v - bmin) / (100 - bmin));
      const x = padX + i * bw + bw * 0.2, y = H - padB - h;
      const col = i === maxI ? '#e4ff3a' : i === minI ? '#ff5a5f' : '#8b7cff';
      out += `<rect x="${x}" y="${y}" width="${bw * 0.6}" height="${h}" rx="${bw * 0.3}" fill="${col}" opacity="${i === maxI || i === minI ? 1 : .75}"/>
        <text x="${x + bw * 0.3}" y="${y - 8}" text-anchor="middle" class="val sm" fill="${col}">${v}</text>
        <text x="${x + bw * 0.3}" y="${H - 18}" text-anchor="middle" class="ax sm">${esc(labels[i])}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="chart">${out}</svg>`;
  }

  return { line, radar, gauge, bars, esc };
})();
