// Gráficos SVG e estatísticas calculadas só a partir do que foi registrado
const Charts = {
  draw(points, unit = '', bars = false) {
    if (!points.length) return '<p class="mut">Sem dados ainda.</p>';
    const p = points.slice(-30), max = Math.max(...p.map(d => d.v), 1), min = bars ? 0 : Math.min(...p.map(d => d.v));
    const span = max - min || 1, x = i => p.length > 1 ? 14 + i * 292 / (p.length - 1) : 160, y = v => 130 - (v - min) / span * 100;
    const w = Math.min(36, 260 / p.length);
    const body = bars
      ? p.map((d, i) => `<rect x="${14 + (i + .5) * 292 / p.length - w / 2}" y="${y(d.v)}" width="${w}" height="${130 - y(d.v)}" rx="4" fill="#b6ff2e"/>`).join('')
      : `<polyline fill="none" stroke="#b6ff2e" stroke-width="3" points="${p.map((d, i) => x(i) + ',' + y(d.v)).join(' ')}"/>` +
        p.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.v)}" r="4" fill="#b6ff2e"/>`).join('');
    return `<svg class="chart" viewBox="0 0 320 154" role="img" aria-label="Gráfico: ${p.map(d => d.l + ' ' + fmt(d.v)).join(', ')}">
      <text x="4" y="14">máx. ${fmt(max)} ${unit}${min && min !== max ? ' · mín. ' + fmt(min) : ''}</text>${body}
      <text x="4" y="150">${p[0].l}</text><text x="316" y="150" text-anchor="end">${p.length > 1 ? p[p.length - 1].l : ''}</text></svg>`;
  }
};
const fmt = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const day = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
const volume = s => s.ex.reduce((t, e) => t + e.sets.reduce((a, x) => a + x.kg * x.r, 0), 0);
const setCount = s => s.ex.reduce((t, e) => t + e.sets.length, 0);
const minutes = s => Math.max(0, Math.round((new Date(s.end) - new Date(s.start)) / 60000));
const same = (a, b) => a.id === b.id || a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
// todas as vezes que um exercício foi feito, da mais antiga para a mais recente
const exHistory = (ex, list) => list.flatMap(s => s.ex.filter(e => same(e, ex)).map(e => ({
  date: s.start, sets: e.sets, note: e.note,
  kg: Math.max(...e.sets.map(x => x.kg)), reps: e.sets.reduce((a, x) => a + x.r, 0),
  maxR: Math.max(...e.sets.map(x => x.r)), vol: e.sets.reduce((a, x) => a + x.kg * x.r, 0)
})));
// recorde só conta quando existe registro anterior para superar
const records = (s, before) => s.ex.flatMap(e => {
  const old = exHistory(e, before), now = exHistory(e, [s])[0];
  if (!old.length) return [];
  return [['kg', 'carga', ' kg'], ['maxR', 'repetições', ' reps'], ['vol', 'volume', ' kg']]
    .filter(([k]) => now[k] > Math.max(...old.map(h => h[k])))
    .map(([k, label, u]) => `${e.name}: ${label} ${fmt(now[k])}${u}`);
});
const setsText = sets => sets.map(x => `${fmt(x.kg)} kg × ${x.r}`).join(', ');
