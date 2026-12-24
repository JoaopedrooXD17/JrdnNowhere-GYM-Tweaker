// Estado, navegação, painel inicial e evolução
const S = { plans: null, next: 'A', active: null, sessions: [], packs: [], settings: {}, sub: 'fichas', page: 'home', tab: 'A', exKey: 0, cmp: [] };
const view = document.getElementById('view');
const render = html => { view.innerHTML = html; };

async function load() {
  S.plans = await DB.get('plans');
  // aplica as fichas atuais uma única vez, também em quem já tinha aberto o app; o histórico não é tocado
  if (!S.plans || !await DB.get('fichas-v2')) { S.plans = defaultPlans(); await DB.set('plans', S.plans); await DB.set('fichas-v2', true); }
  S.next = await DB.get('next') || 'A';
  S.active = await DB.get('active') || null;
  S.sessions = await DB.sessions();
  S.cmp = [];
  S.packs = await DB.get('packs') || [];
  S.settings = { theme: 'red', ...await DB.get('settings') };
  Settings.apply();
}

function home() {
  const h = new Date().getHours(), last = S.sessions[S.sessions.length - 1], a = S.active, l = a ? a.letter : S.next;
  const month = S.sessions.filter(s => new Date(s.start).toDateString().slice(4, 7) + new Date(s.start).getFullYear() === new Date().toDateString().slice(4, 7) + new Date().getFullYear());
  return `<img class="logo" src="${Settings.logo()}" alt="Logo"><p class="mut">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <h1 class="name">${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${`,<br><span>${esc(Perfil.name())}</span>`}</h1>
    <section class="card hero"><h2 style="margin:0">${a ? 'TREINO EM ANDAMENTO' : 'SEU PRÓXIMO TREINO'}</h2>
    <div class="letter">${l}</div><h3>${esc(a ? a.name : S.plans[l].name)}</h3>
    <div class="track" aria-label="Sequência">${DB.LETTERS.map(x => `<span class="${x === l ? 'on' : ''}">${x}</span>`).join('')}</div>
    <button class="primary big" data-a="start">${a ? 'CONTINUAR TREINO' : 'INICIAR TREINO'}</button></section>
    <div class="grid"><div class="card"><b>${last ? 'Treino ' + last.letter : 'Nenhum'}</b>último treino</div>
    <div class="card"><b>${last ? day(last.start) : 'Sem data'}</b>última atividade</div>
    <div class="card"><b>${S.sessions.length}</b>treinos realizados</div><div class="card"><b>${month.length}</b>neste mês</div></div>
    <h2>Volume por treino</h2><div class="card">${Charts.draw(S.sessions.slice(-8).map(s => ({ v: volume(s), l: day(s.start) })), 'kg', true)}</div>`;
}

function evolution() {
  const all = S.sessions;
  if (!all.length) return '<h1>Evolução</h1><p class="mut">Finalize um treino para começar a acompanhar sua evolução.</p>';
  const months = {};
  all.forEach(s => { const d = new Date(s.start), k = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; months[k] = (months[k] || 0) + 1; });
  const exs = [];
  all.slice().reverse().forEach(s => s.ex.forEach(e => { if (!exs.some(x => same(x, e))) exs.push(e); }));
  const ex = exs[S.exKey] || exs[0], h = exHistory(ex, all);
  const series = (k, u) => Charts.draw(h.map(x => ({ v: x[k], l: day(x.date) })), u);
  const recent = all.filter(s => Date.now() - new Date(s.start) < 28 * 864e5).length;
  const [ia, ib] = S.cmp.length ? S.cmp : [Math.max(0, all.length - 2), all.length - 1];
  const A = all[ia], B = all[ib];
  const opts = sel => all.map((s, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${day(s.start)} treino ${s.letter}</option>`).join('');
  const names = [...A.ex, ...B.ex].filter((e, i, arr) => arr.findIndex(x => same(x, e)) === i);
  const cell = (s, e) => { const f = s.ex.find(x => same(x, e)); return f ? setsText(f.sets) : 'não feito'; };
  return `<h1>Evolução</h1><div class="grid"><div class="card"><b>${fmt(all.reduce((t, s) => t + volume(s), 0))} kg</b>volume total</div>
    <div class="card"><b>${fmt(recent / 4)}</b>treinos por semana (últimos 28 dias)</div></div>
    <div class="card hero"><h3>Frequência da semana: <span class="neon">${weekCount(all)}</span></h3><p class="mut">Treinos de segunda a domingo.</p></div>
    <h2>IMC</h2><div class="card">${imc(S.settings)}</div>
    <h2>Séries por músculo (7 dias)</h2><div class="card">${Charts.muscles(all)}</div>
    <h2>Calorias estimadas</h2><div class="card">${all.some(s => num(s.peso || S.settings.peso)) ? `${Charts.draw(all.map(s => ({ v: kcal(s, S.settings), l: day(s.start) })), 'kcal', true)}<p class="mut">Estimativa pelo seu peso, duração (até 3 h) e intensidade. O gasto real pode ser bem diferente.</p>` : '<p class="mut">Informe seu peso em Ajustes para ver a estimativa.</p>'}</div>
    <h2>Treinos por mês</h2><div class="card">${Charts.draw(Object.entries(months).map(([l, v]) => ({ l, v })), '', true)}</div>
    <h2>Volume total por treino</h2><div class="card">${Charts.draw(all.map(s => ({ v: volume(s), l: day(s.start) })), 'kg')}</div>
    <h2>Por exercício</h2><select data-s="ex" aria-label="Exercício">${exs.map((e, i) => `<option value="${i}" ${e === ex ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
    <div class="card"><h3>Maior carga</h3>${series('kg', 'kg')}<h3>Força máxima estimada (1RM)</h3>${Charts.draw(h.map(x => ({ v: oneRM(x.sets), l: day(x.date) })).filter(p => p.v), 'kg')}<h3>Repetições totais</h3>${series('reps', 'reps')}<h3>Volume</h3>${series('vol', 'kg')}</div>
    <div class="card"><h3>Recordes pessoais</h3><p>Carga: ${fmt(Math.max(...h.map(x => x.kg)))} kg</p><p>Repetições em uma série: ${Math.max(...h.map(x => x.maxR))}</p><p>Volume em um treino: ${fmt(Math.max(...h.map(x => x.vol)))} kg</p></div>
    <div class="card"><h3>Registros</h3>${h.slice().reverse().map(x => `<p><span class="mut">${day(x.date)}</span> ${setsText(x.sets)}</p>`).join('')}</div>
    <h2>Comparar treinos</h2><div class="row" style="flex-wrap:nowrap"><select data-s="a" aria-label="Primeiro treino">${opts(ia)}</select><select data-s="b" aria-label="Segundo treino">${opts(ib)}</select></div>
    <div class="card scroll"><table><tr><th>Exercício</th><th>${day(A.start)}</th><th>${day(B.start)}</th></tr>${names.map(e => `<tr><td>${esc(e.name)}</td><td>${cell(A, e)}</td><td>${cell(B, e)}</td></tr>`).join('')}
    <tr><th>Volume</th><th>${fmt(volume(A))} kg</th><th>${fmt(volume(B))} kg</th></tr></table></div>`;
}

function go(page, keepScroll) {
  S.page = page;
  render({ home, plans: () => Workouts.plansView(), history: () => History.view(), evo: evolution, run: () => Workouts.view(), config: Settings.view }[page]());
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === page));
  if (!keepScroll) scrollTo(0, 0);
  Timer.draw();
}

document.addEventListener('click', async ev => {
  const el = ev.target.closest('button');
  if (!el || !S.plans) return; // antes do registro não há dados
  const { go: page, a, t, sec, i, j, l, id } = el.dataset;
  if (page) return go(page);
  if (t) return Timer.act(t);
  if (sec) return Timer.start(+sec);
  const ex = S.active?.ex[i], plan = S.plans[S.tab];
  const redraw = () => go(S.page, true);
  switch (a) {
    case 'start': return Workouts.start();
    case 'done': {
      Timer.unlock();
      const s = ex.sets[j]; s.done = !s.done;
      el.classList.toggle('on', s.done); el.setAttribute('aria-pressed', s.done);
      if (s.done) Timer.start(ex.rest); else Workouts.save();
      return;
    }
    case 'review': return Workouts.summary();
    case 'confirm': return Workouts.confirm();
    case 'back': return go('run');
    case 'discard':
      if (confirm('Descartar este treino? O próximo treino continua o mesmo.')) { S.active = null; await DB.set('active', null); go('home'); }
      return;
    case 'tab': S.tab = l; return redraw();
    case 'addEx': plan.ex.push({ id: uid(), name: 'Novo exercício', muscles: '', sets: 3, reps: 12, kg: 0, rest: 60 }); break;
    case 'delEx': if (!confirm('Remover da ficha? O histórico será mantido.')) return; plan.ex.splice(i, 1); break;
    case 'up': if (+i) plan.ex.splice(i - 1, 0, ...plan.ex.splice(i, 1)); break;
    case 'usePack': case 'sharePack': case 'savePack': case 'delPack': return Packs.act(a, id);
    case 'theme': S.settings.theme = id; await Settings.save(); return redraw();
    case 'wipe':
      if (!confirm('Apagar TODO o histórico de treinos neste aparelho? Não dá para desfazer.')) return;
      await DB.wipe(); await load(); go('home'); return;
    case 'sub': S.sub = id; return redraw();
    case 'open': return History.detail(id);
    case 'json': return History.json();
    case 'csv': return History.csv();
    default: return;
  }
  await DB.set('plans', S.plans); redraw();
});
document.addEventListener('input', ev => {
  const d = ev.target.dataset;
  if (d.g) { S.settings[d.g] = ev.target.value; Settings.save(); }
  else if (d.c) { if (d.c !== 'nome' || ev.target.value.trim()) Perfil.save({ [d.c]: ev.target.value }); }
  else if (d.f) Workouts.input(ev.target);
  else if (d.p) Workouts.planInput(ev.target);
});
document.addEventListener('change', ev => {
  const el = ev.target, k = el.dataset.s;
  if (el.id === 'import' && el.files[0]) return History.importFile(el.files[0]);
  if (el.id === 'packFile' && el.files[0]) return Packs.importFile(el.files[0]);
  if (!k) return;
  if (k === 'ex') S.exKey = +el.value;
  else { const n = S.sessions.length; S.cmp = S.cmp.length ? S.cmp : [Math.max(0, n - 2), n - 1]; S.cmp[k === 'a' ? 0 : 1] = +el.value; }
  go('evo', true);
});

(async () => {
  try {
    const perfil = await Perfil.start(); await DB.open(perfil.db); await load(); go('home');
    setInterval(() => Timer.tick(), 500);
    navigator.storage?.persist?.();
  } catch (e) { render(`<h1>Não foi possível abrir o banco de dados</h1><p>Saia da navegação privada e recarregue a página. (${e?.message || e})</p>`); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
})();
