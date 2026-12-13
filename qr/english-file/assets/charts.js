const LV = ['A1', 'A2', 'B1', 'B2', 'C1'];
const BOOK = {A1: 'Elementary', A2: 'Pre-intermediate', B1: 'Intermediate', B2: 'Upper-intermediate', C1: 'Advanced'};
const THEMES = ['Core verbs & patterns', 'Questions', 'Nouns, pronouns & quantity', 'Prepositions', 'Comparison', 'Past forms', 'Present perfect', 'Future forms', 'Modals', 'Gerunds & infinitives', 'Conditionals & wishes', 'Passive', 'Reported speech', 'Relative clauses', 'Linking, adverbs & emphasis'];
const GROUPS = ['Listening', 'Speaking', 'Reading', 'Writing', 'Controlled practice', 'Memorise & recall', 'Other'];
const TYPES = ['listen and repeat', 'speaking: role play', 'speaking: personalised questions', 'speaking: discussion'];
const TYPE_LABEL = {'listen and repeat': 'Listen and repeat', 'speaking: role play': 'Role play', 'speaking: personalised questions': 'Personalised questions', 'speaking: discussion': 'Discussion'};

const colr = (i) => dash.colors[i % dash.colors.length];
const lvCol = (l) => colr(LV.indexOf(l));
const num = (v) => (v === null || v === undefined || v === '' ? null : +v);
const fmt = d3.format(',');

/* ---------- calculated values ---------- */
dash.calc('textStats', {
  inputs: ['readings', 'listenings'],
  title: 'Text length by level',
  description: 'For each book: number of reading texts, median, mean, shortest and longest reading text, and the median and longest printed listening script, in words.',
  fn: (readings, listenings) => LV.map((l) => {
    const r = readings.filter((d) => d.cefr === l).map((d) => +d.words);
    const s = listenings.filter((d) => d.cefr === l && d.words !== null && d.words !== '').map((d) => +d.words);
    return {cefr: l, read_texts: r.length, read_median: Math.round(d3.median(r)), read_mean: Math.round(d3.mean(r)), read_min: d3.min(r), read_max: d3.max(r), scripts: s.length, listen_median: Math.round(d3.median(s)), listen_max: d3.max(s)};
  }),
});

dash.calc('writingReq', {
  inputs: ['writing'],
  title: 'Writing word targets by level',
  description: 'For each book: number of writing tasks, how many state a word target, and the longest word target.',
  fn: (writing) => LV.map((l) => {
    const w = writing.filter((d) => d.cefr === l);
    const c = w.filter((d) => d.required_words !== null && d.required_words !== '').map((d) => +d.required_words);
    return {cefr: l, tasks: w.length, with_target: c.length, longest_target: c.length ? d3.max(c) : 0};
  }),
});

dash.calc('exMix', {
  inputs: ['exercises'],
  title: 'Exercise mix by level',
  description: 'Share of each book\'s exercises in each activity group, in per cent.',
  fn: (exercises) => {
    const out = [];
    LV.forEach((l) => {
      const e = exercises.filter((d) => d.cefr === l);
      const total = d3.sum(e, (d) => +d.count);
      d3.rollups(e, (v) => d3.sum(v, (d) => +d.count), (d) => d.group).forEach(([group, count]) => {
        out.push({cefr: l, group, count, share: Math.round((1000 * count) / total) / 10});
      });
    });
    return out;
  },
});

dash.calc('exTypes', {
  inputs: ['exercises', 'levels'],
  title: 'Selected exercise types per unit',
  description: 'Listen and repeat, role play, personalised questions and discussion exercises, divided by the number of analysed units.',
  fn: (exercises, levels) => {
    const out = [];
    LV.forEach((l) => {
      const units = +levels.find((d) => d.cefr === l).units_analysed;
      TYPES.forEach((t) => {
        const r = exercises.find((d) => d.cefr === l && d.type === t);
        out.push({cefr: l, type: t, per_unit: Math.round((10 * (r ? +r.count : 0)) / units) / 10});
      });
    });
    return out;
  },
});

dash.calc('jumps', {
  inputs: ['levels', 'readings', 'listenings'],
  title: 'Change between consecutive levels',
  description: 'Per cent change from one book to the next for eight measures. Per unit measures use the analysed units; median text lengths use every text with a word count.',
  fn: (levels, readings, listenings) => {
    const med = (rows, l) => d3.median(rows.filter((d) => d.cefr === l && d.words !== null && d.words !== ''), (d) => +d.words);
    const M = [
      ['Reading words per unit (all texts added up)', (l) => +levels.find((d) => d.cefr === l).reading_words_avg],
      ['Reading texts per unit', (l) => +levels.find((d) => d.cefr === l).reading_texts_avg],
      ['Length of a typical reading text (median)', (l) => med(readings, l)],
      ['Audioscript words per unit (all scripts added up)', (l) => +levels.find((d) => d.cefr === l).audio_words_avg],
      ['Length of a typical listening script (median)', (l) => med(listenings, l)],
      ['Vocabulary items per unit', (l) => +levels.find((d) => d.cefr === l).vocab_total_avg],
      ['Grammar points per unit', (l) => +levels.find((d) => d.cefr === l).grammar_avg],
      ['Functional phrases per unit', (l) => +levels.find((d) => d.cefr === l).functional_avg],
    ];
    const out = [];
    M.forEach(([metric, get]) => {
      for (let i = 1; i < LV.length; i++) {
        const a = get(LV[i - 1]);
        const b = get(LV[i]);
        out.push({metric, step: LV[i - 1] + '→' + LV[i], from: a, to: b, pct: Math.round((100 * (b - a)) / a)});
      }
    });
    return out;
  },
});

/* ---------- helpers ---------- */
function ready(el, ids) {
  const st = ids.map((i) => dash.data(i).status);
  if (st.includes('loading')) return false;
  el.classList.remove('dash-skeleton');
  if (st.some((s) => s !== 'ok')) {
    const p = document.createElement('div');
    p.className = 'ef-fail';
    p.textContent = st.includes('error') ? 'This part could not load its data.' : '—';
    el.replaceChildren(p);
    return false;
  }
  return true;
}
function makeTip(box) {
  const t = document.createElement('div');
  t.className = 'ef-tip';
  box.appendChild(t);
  return {
    show(lines, x, y) {
      t.replaceChildren(...lines.map((s, i) => { const d = document.createElement('div'); if (i === 0) d.className = 'ef-tip-h'; d.textContent = s; return d; }));
      t.style.display = 'block';
      const bw = box.clientWidth;
      let left = x + 14;
      if (left + t.offsetWidth > bw) left = x - t.offsetWidth - 14;
      t.style.left = Math.max(0, left) + 'px';
      t.style.top = Math.max(0, y - t.offsetHeight - 8) + 'px';
    },
    hide() { t.style.display = 'none'; },
  };
}
function svgIn(el, w, h, label) {
  return d3.select(el).append('svg').attr('width', w).attr('height', h).attr('viewBox', `0 0 ${w} ${h}`).attr('role', 'img').attr('aria-label', label);
}
function textWidth(svg, s, size) {
  const t = svg.append('text').attr('font-size', size).text(s);
  const w = t.node().getComputedTextLength();
  t.remove();
  return w;
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/* ---------- single values ---------- */
dash.draw('v', (node) => {
  const d = dash.data(node.dataset.source);
  if (d.status !== 'loading') node.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !Array.isArray(d.data)) { node.textContent = '—'; return; }
  let row = d.data[0];
  if (node.dataset.where) {
    const [k, v] = node.dataset.where.split('=');
    row = d.data.find((r) => String(r[k]) === v);
  }
  const val = row ? num(row[node.dataset.field]) : null;
  node.textContent = val === null || Number.isNaN(val) ? '—' : fmt(val);
});

/* ---------- 02 heatmap ---------- */
dash.draw('heat', (box) => {
  if (!ready(box, ['jumps'])) return;
  const rows = dash.data('jumps').data;
  const steps = LV.slice(1).map((l, i) => LV[i] + '→' + l);
  const metrics = [...new Set(rows.map((r) => r.metric))];
  const maxAbs = d3.max(rows, (r) => Math.abs(r.pct)) || 1;
  const t = el('table', 'ef-heat');
  t.setAttribute('aria-label', 'Per cent change between consecutive levels for eight measures');
  const hr = el('tr');
  hr.appendChild(el('th', '', 'Measure'));
  steps.forEach((s) => hr.appendChild(el('th', '', s.replace('→', ' → '))));
  const th = el('thead'); th.appendChild(hr); t.appendChild(th);
  const tb = el('tbody');
  metrics.forEach((m) => {
    const tr = el('tr');
    tr.appendChild(el('td', '', m));
    steps.forEach((s) => {
      const r = rows.find((x) => x.metric === m && x.step === s);
      const td = el('td', 'ef-cell');
      if (r) {
        const a = Math.round(12 + (68 * Math.abs(r.pct)) / maxAbs);
        const c = r.pct >= 0 ? colr(0) : colr(3);
        td.style.background = `color-mix(in srgb, ${c} ${a}%, transparent)`;
        td.textContent = (r.pct > 0 ? '▲ +' : r.pct < 0 ? '▼ ' : '') + r.pct + '%';
        const short = (v) => fmt(v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
        const sm = el('small', '', `${short(r.from)} → ${short(r.to)}`);
        td.appendChild(sm);
      } else td.textContent = '—';
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  box.replaceChildren(t);
});

/* ---------- 03 input lines ---------- */
dash.draw('input', (box) => {
  if (!ready(box, ['levels'])) return;
  const data = dash.data('levels').data;
  const series = [
    {key: 'reading_words_avg', label: 'Reading words per unit', c: colr(0)},
    {key: 'audio_words_avg', label: 'Audioscript words per unit', c: colr(1)},
  ];
  box.replaceChildren();
  const legend = el('div', 'ef-legend');
  series.forEach((s) => { const sp = el('span'); const i = el('i'); i.style.background = s.c; sp.append(i, s.label); legend.appendChild(sp); });
  box.appendChild(legend);
  const W = box.clientWidth, H = 260;
  const svg = svgIn(box, W, H, 'Line chart: reading and audioscript words per unit from A1 to C1');
  const yMax = d3.max(data, (d) => Math.max(+d.reading_words_avg, +d.audio_words_avg));
  const y = d3.scaleLinear().domain([0, yMax * 1.1]).nice().range([H - 30, 14]);
  const yl = textWidth(svg, fmt(y.domain()[1]), 11) + 10;
  const x = d3.scalePoint().domain(LV).range([yl + 24, W - 30]);
  svg.append('g').attr('class', 'ef-grid').attr('transform', `translate(${yl},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - yl - 10)).tickFormat(''));
  svg.append('g').attr('class', 'ef-axis').attr('transform', `translate(${yl},0)`).call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  svg.append('g').attr('class', 'ef-axis').attr('transform', `translate(0,${H - 30})`).call(d3.axisBottom(x).tickSize(0).tickPadding(10)).call((g) => g.select('.domain').remove());
  const tip = makeTip(box);
  series.forEach((s) => {
    const pts = LV.map((l) => ({l, v: +data.find((d) => d.cefr === l)[s.key]}));
    svg.append('path').datum(pts).attr('fill', 'none').style('stroke', s.c).attr('stroke-width', 2.5).attr('d', d3.line().x((d) => x(d.l)).y((d) => y(d.v)));
    svg.selectAll(null).data(pts).join('circle').attr('cx', (d) => x(d.l)).attr('cy', (d) => y(d.v)).attr('r', 4.5).style('fill', s.c)
      .on('pointerenter pointermove', (e, d) => { const [px, py] = d3.pointer(e, box); tip.show([`${d.l} · ${BOOK[d.l]}`, `${s.label}: ${fmt(d.v)}`], px, py); })
      .on('pointerleave', () => tip.hide());
    if (W > 420) {
      svg.selectAll(null).data(pts).join('text').attr('x', (d) => x(d.l)).attr('y', (d) => { const row = data.find((r) => r.cefr === d.l); const other = s.key === 'audio_words_avg' ? +row.reading_words_avg : +row.audio_words_avg; return y(d.v) + (d.v >= other ? -10 : 18); }).attr('text-anchor', 'middle').attr('font-size', 11).style('fill', 'var(--cds-text-secondary)').text((d) => fmt(Math.round(d.v)));
    }
  });
});

/* ---------- 03 totals table ---------- */
dash.draw('totals', (tb) => {
  const d = dash.data('levels');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const cols = ['cefr', 'book', 'units_analysed', 'reading_words_avg', 'reading_words_total', 'audio_words_avg', 'audio_words_total', 'vocab_total_avg', 'vocab_total_total', 'exercises_avg', 'exercises_total'];
  LV.forEach((l) => {
    const r = d.data.find((x) => x.cefr === l);
    if (!r) return;
    const tr = el('tr');
    cols.forEach((c) => {
      const isNum = !['cefr', 'book'].includes(c);
      const td = el('td', c.endsWith('_total') ? 'ef-tot' : '', isNum ? fmt(+r[c]) : r[c]);
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
});

/* ---------- 04 strip plots ---------- */
function strip(box, srcId, statKey, label, titleOf) {
  if (!ready(box, [srcId, 'textStats'])) return;
  const rows = dash.data(srcId).data.filter((d) => d.words !== null && d.words !== '');
  const stats = dash.data('textStats').data;
  box.replaceChildren();
  const W = box.clientWidth, rowH = 54, top = 10, H = top + rowH * LV.length + 30;
  const svg = svgIn(box, W, H, label);
  const left = 44;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (d) => +d.words) * 1.04]).nice().range([left, W - 16]);
  const yc = (l) => top + rowH * LV.indexOf(l) + rowH / 2;
  svg.append('g').attr('class', 'ef-grid').attr('transform', `translate(0,${H - 30})`).call(d3.axisBottom(x).ticks(W < 500 ? 4 : 8).tickSize(-(H - 30 - top)).tickFormat(''));
  svg.append('g').attr('class', 'ef-axis').attr('transform', `translate(0,${H - 30})`).call(d3.axisBottom(x).ticks(W < 500 ? 4 : 8).tickSize(0).tickPadding(8).tickFormat((v) => fmt(v) + (v === x.domain()[1] ? ' words' : ''))).call((g) => g.select('.domain').remove());
  svg.selectAll(null).data(LV).join('text').attr('x', 0).attr('y', (l) => yc(l) + 5).attr('font-size', 15).attr('font-family', 'var(--font-anthropic-serif)').style('fill', 'var(--color-fg)').text((l) => l);
  const tip = makeTip(box);
  const jit = (i) => ((Math.sin((i + 1) * 12.9898) * 43758.5453) % 1) * 15;
  svg.selectAll(null).data(rows).join('circle')
    .attr('cx', (d) => x(+d.words)).attr('cy', (d, i) => yc(d.cefr) + jit(i)).attr('r', 5)
    .style('fill', (d) => lvCol(d.cefr)).attr('fill-opacity', 0.55).style('stroke', (d) => lvCol(d.cefr)).attr('stroke-width', 1)
    .on('pointerenter pointermove', (e, d) => { const [px, py] = d3.pointer(e, box); tip.show(titleOf(d), px, py); })
    .on('pointerleave', () => tip.hide());
  LV.forEach((l) => {
    const s = stats.find((r) => r.cefr === l);
    if (!s || s[statKey] === null) return;
    const mx = x(s[statKey]);
    svg.append('line').attr('x1', mx).attr('x2', mx).attr('y1', yc(l) - 22).attr('y2', yc(l) + 22).style('stroke', 'var(--color-fg)').attr('stroke-width', 2.5);
    svg.append('text').attr('x', mx + 5).attr('y', yc(l) - 14).attr('font-size', 11).style('fill', 'var(--color-fg)').text('median ' + fmt(s[statKey]));
  });
}
dash.draw('stripRead', (box) => strip(box, 'readings', 'read_median', 'Strip plot of every reading text by length, one row per level', (d) => [d.title, `${d.cefr} · unit ${d.unit} · ${d.genre}`, `${fmt(+d.words)} words`]));
dash.draw('stripListen', (box) => strip(box, 'listenings', 'listen_median', 'Strip plot of every printed listening script by length, one row per level', (d) => [`${d.type}, track ${d.track}`, `${d.cefr} · unit ${d.unit}`, `${fmt(+d.words)} words`]));

/* ---------- 05 grammar matrix ---------- */
dash.draw('matrix', (box) => {
  if (!ready(box, ['grammar', 'levels'])) return;
  const g = dash.data('grammar').data;
  const lv = dash.data('levels').data;
  const maxN = d3.max(d3.rollups(g, (v) => v.length, (d) => d.theme, (d) => d.cefr).flatMap(([, a]) => a.map(([, n]) => n))) || 1;
  const t = el('table', 'ef-matrix');
  t.setAttribute('aria-label', 'Grammar points by area and level');
  const hr = el('tr');
  hr.appendChild(el('th', 'ef-rowh', 'Grammar area'));
  LV.forEach((l) => {
    const r = lv.find((x) => x.cefr === l);
    const h = el('th');
    h.style.borderBottom = `3px solid ${lvCol(l)}`;
    h.append(l + ' · ' + BOOK[l]);
    h.appendChild(el('small', '', `${fmt(+r.grammar_avg)} points per unit`));
    hr.appendChild(h);
  });
  const th = el('thead'); th.appendChild(hr); t.appendChild(th);
  const tb = el('tbody');
  THEMES.forEach((theme) => {
    const tr = el('tr');
    tr.appendChild(el('th', 'ef-rowh', theme));
    LV.forEach((l) => {
      const pts = g.filter((d) => d.theme === theme && d.cefr === l);
      const td = el('td');
      if (pts.length) {
        td.style.background = `color-mix(in srgb, ${lvCol(l)} ${Math.round(10 + (30 * pts.length) / maxN)}%, transparent)`;
        const ul = el('ul');
        pts.forEach((p) => { const li = el('li', '', p.point); li.appendChild(el('span', 'ef-u', 'u' + p.unit)); ul.appendChild(li); });
        td.appendChild(ul);
      } else {
        td.style.background = 'transparent';
        td.style.borderBottom = '1px dotted var(--color-border-line)';
      }
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  box.replaceChildren(t);
});

/* ---------- 06 vocabulary ---------- */
dash.draw('vocab', (box) => {
  if (!ready(box, ['levels'])) return;
  const data = dash.data('levels').data;
  const parts = [{key: 'vocab_unit_avg', label: 'On the unit pages', c: colr(0)}, {key: 'vocab_bank_avg', label: 'In the Vocabulary Bank', c: colr(2)}];
  box.replaceChildren();
  const legend = el('div', 'ef-legend');
  parts.forEach((s) => { const sp = el('span'); const i = el('i'); i.style.background = s.c; sp.append(i, s.label); legend.appendChild(sp); });
  box.appendChild(legend);
  const W = box.clientWidth, rowH = 38, H = rowH * LV.length + 6;
  const svg = svgIn(box, W, H, 'Stacked bars: vocabulary items per unit on unit pages and in the Vocabulary Bank, by level');
  const endLabel = 'unique: 000.0';
  const right = textWidth(svg, endLabel, 11) + 12;
  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => +d.vocab_unit_avg + +d.vocab_bank_avg)]).range([40, W - right]);
  const tip = makeTip(box);
  LV.forEach((l, i) => {
    const r = data.find((d) => d.cefr === l);
    const yy = i * rowH + 6;
    svg.append('text').attr('x', 0).attr('y', yy + 17).attr('font-size', 15).attr('font-family', 'var(--font-anthropic-serif)').style('fill', 'var(--color-fg)').text(l);
    let x0 = 0;
    parts.forEach((p) => {
      const v = +r[p.key];
      svg.append('rect').attr('x', x(x0)).attr('y', yy).attr('width', Math.max(0, x(x0 + v) - x(x0))).attr('height', 24).style('fill', p.c)
        .on('pointerenter pointermove', (e) => { const [px, py] = d3.pointer(e, box); tip.show([`${l} · ${BOOK[l]}`, `${p.label}: ${fmt(v)} per unit`], px, py); })
        .on('pointerleave', () => tip.hide());
      if (x(x0 + v) - x(x0) > 34) svg.append('text').attr('x', x(x0) + 6).attr('y', yy + 16).attr('font-size', 11).style('fill', 'var(--color-bg)').attr('pointer-events', 'none').text(fmt(Math.round(v)));
      x0 += v;
    });
    svg.append('text').attr('x', x(x0) + 6).attr('y', yy + 16).attr('font-size', 11).style('fill', 'var(--color-fg)').text('unique: ' + fmt(+r.vocab_total_avg));
  });
});

dash.draw('vsets', (box) => {
  if (!ready(box, ['vocab_sets'])) return;
  const rows = dash.data('vocab_sets').data;
  box.replaceChildren();
  LV.forEach((l) => {
    const col = el('div', 'ef-col');
    const h = el('h4', '', l);
    h.style.borderTop = `3px solid ${lvCol(l)}`;
    h.style.paddingTop = '6px';
    h.appendChild(el('small', '', BOOK[l]));
    col.appendChild(h);
    const ul = el('ul', 'ef-list');
    rows.filter((d) => d.cefr === l).sort((a, b) => +b.items - +a.items).slice(0, 6).forEach((d) => {
      const li = el('li');
      li.append(el('span', '', d.set), el('span', '', `${d.items} items`));
      ul.appendChild(li);
    });
    col.appendChild(ul);
    box.appendChild(col);
  });
});

/* ---------- 07 functional ---------- */
dash.draw('func', (box) => {
  if (!ready(box, ['levels'])) return;
  const data = dash.data('levels').data;
  box.replaceChildren();
  const W = box.clientWidth, H = 230;
  const svg = svgIn(box, W, H, 'Bar chart: functional phrases per unit by level');
  const x = d3.scaleBand().domain(LV).range([10, W - 10]).padding(0.28);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => +d.functional_avg) * 1.15]).range([H - 26, 10]);
  svg.append('g').attr('class', 'ef-axis').attr('transform', `translate(0,${H - 26})`).call(d3.axisBottom(x).tickSize(0).tickPadding(8));
  const tip = makeTip(box);
  LV.forEach((l) => {
    const v = +data.find((d) => d.cefr === l).functional_avg;
    svg.append('rect').attr('x', x(l)).attr('width', x.bandwidth()).attr('y', y(v)).attr('height', y(0) - y(v)).style('fill', lvCol(l))
      .on('pointerenter pointermove', (e) => { const [px, py] = d3.pointer(e, box); tip.show([`${l} · ${BOOK[l]}`, `${fmt(v)} functional phrases per unit`], px, py); })
      .on('pointerleave', () => tip.hide());
    svg.append('text').attr('x', x(l) + x.bandwidth() / 2).attr('y', y(v) - 6).attr('text-anchor', 'middle').attr('font-size', 12).style('fill', 'var(--color-fg)').text(fmt(v));
  });
});

dash.draw('funcs', (box) => {
  if (!ready(box, ['functions'])) return;
  const rows = dash.data('functions').data;
  box.replaceChildren();
  const ul = el('ul', 'ef-list');
  LV.forEach((l) => {
    const seen = new Set();
    const areas = rows.filter((d) => d.cefr === l && !/^social english/i.test(d.area)).map((d) => d.area.replace(/\s[–-]\s.*$/, '').replace(/ \(.*\)$/, '')).filter((a) => (seen.has(a.toLowerCase()) ? false : seen.add(a.toLowerCase())));
    const li = el('li');
    li.style.display = 'grid';
    li.style.gridTemplateColumns = '34px 1fr';
    const code = el('span', '', l);
    code.style.fontFamily = 'var(--font-anthropic-serif)';
    code.style.fontSize = '15px';
    code.style.color = lvCol(l);
    const txt = el('span', '', areas.slice(0, 5).join(' · '));
    txt.style.color = 'var(--color-fg)';
    txt.style.whiteSpace = 'normal';
    li.append(code, txt);
    ul.appendChild(li);
  });
  box.appendChild(ul);
});

/* ---------- 08 exercise mix ---------- */
dash.draw('mix', (box) => {
  if (!ready(box, ['exMix'])) return;
  const rows = dash.data('exMix').data;
  box.replaceChildren();
  const legend = el('div', 'ef-legend');
  GROUPS.forEach((g, i) => { const sp = el('span'); const ic = el('i'); ic.style.background = colr(i); sp.append(ic, g); legend.appendChild(sp); });
  box.appendChild(legend);
  const W = box.clientWidth, rowH = 40, H = rowH * LV.length + 4;
  const svg = svgIn(box, W, H, 'Stacked 100 per cent bars: share of exercises by activity group for each level');
  const x = d3.scaleLinear().domain([0, 100]).range([40, W - 4]);
  const tip = makeTip(box);
  LV.forEach((l, i) => {
    const yy = i * rowH + 4;
    svg.append('text').attr('x', 0).attr('y', yy + 19).attr('font-size', 15).attr('font-family', 'var(--font-anthropic-serif)').style('fill', 'var(--color-fg)').text(l);
    let x0 = 0;
    GROUPS.forEach((g, gi) => {
      const r = rows.find((d) => d.cefr === l && d.group === g);
      if (!r) return;
      const w = x(x0 + r.share) - x(x0);
      svg.append('rect').attr('x', x(x0)).attr('y', yy).attr('width', Math.max(0, w - 1)).attr('height', 28).style('fill', colr(gi))
        .on('pointerenter pointermove', (e) => { const [px, py] = d3.pointer(e, box); tip.show([`${l} · ${g}`, `${r.share}% of exercises (${fmt(r.count)})`], px, py); })
        .on('pointerleave', () => tip.hide());
      if (w > 36) svg.append('text').attr('x', x(x0) + 5).attr('y', yy + 18).attr('font-size', 11).style('fill', 'var(--color-bg)').attr('pointer-events', 'none').text(Math.round(r.share) + '%');
      x0 += r.share;
    });
  });
});

dash.draw('types', (box) => {
  if (!ready(box, ['exTypes'])) return;
  const rows = dash.data('exTypes').data;
  box.replaceChildren();
  const yMax = d3.max(rows, (d) => d.per_unit);
  const items = TYPES.map((t) => {
    const item = el('div', 'ef-sm-item ef-card');
    item.appendChild(el('h5', '', TYPE_LABEL[t]));
    box.appendChild(item);
    return item;
  });
  TYPES.forEach((t, ti) => {
    const item = items[ti];
    const W = item.clientWidth - 2, H = 130;
    const svg = svgIn(item, W, H, `Line chart: ${TYPE_LABEL[t]} exercises per unit from A1 to C1`);
    const x = d3.scalePoint().domain(LV).range([14, W - 14]);
    const y = d3.scaleLinear().domain([0, yMax * 1.15]).range([H - 22, 14]);
    const pts = LV.map((l) => rows.find((d) => d.cefr === l && d.type === t));
    const c = ti < 2 ? colr(3) : colr(0);
    svg.append('g').attr('class', 'ef-axis').attr('transform', `translate(0,${H - 22})`).call(d3.axisBottom(x).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
    svg.append('path').datum(pts).attr('fill', 'none').style('stroke', c).attr('stroke-width', 2.5).attr('d', d3.line().x((d) => x(d.cefr)).y((d) => y(d.per_unit)));
    svg.selectAll(null).data(pts).join('circle').attr('cx', (d) => x(d.cefr)).attr('cy', (d) => y(d.per_unit)).attr('r', 3.5).style('fill', c);
    svg.selectAll(null).data(pts).join('text').attr('x', (d) => x(d.cefr)).attr('y', (d) => y(d.per_unit) - 8).attr('text-anchor', 'middle').attr('font-size', 10.5).style('fill', 'var(--color-fg)').text((d) => fmt(d.per_unit));
  });
});

/* ---------- 09 writing ---------- */
dash.draw('writing', (box) => {
  if (!ready(box, ['writing'])) return;
  const rows = dash.data('writing').data;
  box.replaceChildren();
  LV.forEach((l) => {
    const col = el('div', 'ef-col');
    const h = el('h4', '', l);
    h.style.borderTop = `3px solid ${lvCol(l)}`;
    h.style.paddingTop = '6px';
    h.appendChild(el('small', '', BOOK[l]));
    col.appendChild(h);
    const ul = el('ul', 'ef-list');
    rows.filter((d) => d.cefr === l).forEach((d) => {
      const li = el('li');
      const has = d.required_words !== null && d.required_words !== '';
      const pill = el('span', 'ef-pill' + (has ? ' ef-on' : ''), has ? `${d.required_words} words` : 'no target');
      li.append(el('span', '', d.task), pill);
      ul.appendChild(li);
    });
    col.appendChild(ul);
    box.appendChild(col);
  });
});
