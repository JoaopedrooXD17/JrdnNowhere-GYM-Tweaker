// Gráficos SVG e estatísticas calculadas só a partir do que foi registrado
const Charts = {
  draw(points, unit = '', bars = false) {
    if (!points.length) return '<p class="mut">Sem dados ainda.</p>';
    const p = points.slice(-30), max = Math.max(...p.map(d => d.v), 1), min = bars ? 0 : Math.min(...p.map(d => d.v));
    const span = max - min || 1, x = i => p.length > 1 ? 14 + i * 292 / (p.length - 1) : 160, y = v => 130 - (v - min) / span * 100;
    const w = Math.min(36, 260 / p.length);
    const body = bars
      ? p.map((d, i) => `<rect x="${14 + (i + .5) * 292 / p.length - w / 2}" y="${y(d.v)}" width="${w}" height="${130 - y(d.v)}" rx="4" fill="#ff3b4e"/>`).join('')
      : `<polyline fill="none" stroke="#ff3b4e" stroke-width="3" points="${p.map((d, i) => x(i) + ',' + y(d.v)).join(' ')}"/>` +
        p.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.v)}" r="4" fill="#ff3b4e"/>`).join('');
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

// calorias (estimativa): MET do Compendium of Physical Activities 2024 × 3,5 × peso / 200 por minuto
const kcal = (s, set) => {
  const peso = num(s.peso || set.peso);
  return peso ? Math.round((+set.met || 3.5) * 3.5 * peso / 200 * Math.min(minutes(s), 180)) : 0;
};
// força máxima estimada (fórmula de Epley), só com séries de até 12 repetições
const oneRM = sets => Math.round(Math.max(0, ...sets.filter(x => x.r > 0 && x.r <= 12).map(x => x.kg * (1 + x.r / 30))) * 10) / 10;

Charts.muscles = list => {
  const total = {};
  list.filter(s => Date.now() - new Date(s.start) < 7 * 864e5).forEach(s => s.ex.forEach(e => { const m = e.muscles || 'Outros'; total[m] = (total[m] || 0) + e.sets.length; }));
  const max = Math.max(...Object.values(total));
  return Object.entries(total).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<div class="bar"><span>${esc(m)}</span><div><i style="width:${n / max * 100}%"></i></div><b>${n}</b></div>`).join('') || '<p class="mut">Nenhum treino nos últimos 7 dias.</p>';
};
// quantos treinos desde a segunda-feira desta semana
const weekCount = list => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return list.filter(s => new Date(s.start) >= d).length;
};
// IMC = peso / altura² (faixas da OMS para adultos); altura em cm ou em metros
const imc = set => {
  const peso = num(set.peso), a = num(set.altura), m = a > 3 ? a / 100 : a;
  if (!peso || !m) return '<p class="mut">Informe peso e altura em Ajustes.</p>';
  const v = Math.round(peso / (m * m) * 10) / 10;
  const faixa = v < 18.5 ? 'abaixo do peso' : v < 25 ? 'peso normal' : v < 30 ? 'sobrepeso' : 'obesidade';
  return `<p><b>${fmt(v)}</b>, faixa de ${faixa}</p><p class="mut">Referência para adultos. O IMC não separa músculo de gordura, então quem treina pesado pode aparecer acima do normal.</p>`;
};
