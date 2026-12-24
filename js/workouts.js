// Fichas, treino em andamento e cronômetro de descanso
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => Math.max(0, parseFloat(String(v).replace(',', '.')) || 0);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const RESTS = [30, 45, 60, 90, 120];

const defaultPlans = () => {
  const make = (name, list) => ({ name, ex: list.map(([n, m, sets, reps]) => ({ id: uid(), name: n, muscles: m, sets, reps, kg: 0, rest: 60 })) });
  return {
    A: make('Peito, ombro e tríceps', [['Supino Inclinado Articulado', 'Peito', 4, 10], ['Desenvolvimento Articulado Pronado', 'Ombro', 4, 10], ['Supino Reto HBC', 'Peito', 4, 10], ['Abdução de Ombros Máquina', 'Ombro', 3, 10], ['Flexão de Ombros HBC', 'Ombro', 3, 10], ['Tríceps Barra W no C.O.', 'Tríceps', 3, 12], ['Tríceps Testa com Halter', 'Tríceps', 3, 12]]),
    B: make('Costas e bíceps', [['Puxada Alta pela Frente', 'Costas', 4, 10], ['Remada Baixa Articulada', 'Costas', 4, 10], ['Remada Curvada com Halteres', 'Costas', 3, 10], ['Pulldown com Corda', 'Costas', 3, 12], ['Rosca Direta Barra W', 'Bíceps', 3, 12], ['Rosca Martelo com Halteres', 'Bíceps', 3, 12], ['Rosca Scott Máquina', 'Bíceps', 3, 10]]),
    C: make('Pernas e glúteos', [['Leg Press', 'Pernas e glúteos', 4, 10], ['Leg Press 45°', 'Pernas e glúteos', 4, 10], ['Cadeira Extensora', 'Quadríceps', 3, 12], ['Mesa Flexora', 'Posterior de coxa', 3, 12], ['Cadeira Abdutora', 'Glúteos', 3, 12], ['Cadeira Adutora', 'Adutores', 3, 12], ['Panturrilha no Leg Press', 'Panturrilhas', 4, 15]])
  };
};

const Workouts = {
  async start() {
    if (!S.active) {
      const p = S.plans[S.next];
      if (!p.ex.length) return alert('Adicione exercícios a esta ficha antes de começar.');
      S.active = { id: uid(), letter: S.next, name: p.name, start: new Date().toISOString(), note: '', timer: null,
        ex: p.ex.map(e => {
          const last = exHistory(e, S.sessions).pop();
          return { id: e.id, name: e.name, muscles: e.muscles, rest: e.rest, note: '',
            sets: Array.from({ length: e.sets }, (_, i) => {
              const ref = last && (last.sets[i] || last.sets[last.sets.length - 1]);
              return { r: ref ? ref.r : e.reps, kg: ref ? ref.kg : e.kg, done: false };
            }) };
        }) };
      await this.save();
    }
    go('run');
  },
  save: () => DB.set('active', S.active),
  view() {
    const a = S.active;
    return `<h1>Treino ${a.letter}</h1><p class="neon">Marque ✓ ao terminar cada série: o tempo de descanso começa sozinho.</p><p class="mut">${esc(a.name)}. Iniciado em ${day(a.start)} às ${new Date(a.start).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>` +
      a.ex.map((e, i) => {
        const h = exHistory(e, S.sessions), last = h[h.length - 1];
        return `<section class="card"><h3>${esc(e.name)}</h3><p class="mut">${esc(e.muscles)}</p>
        ${last ? `<p class="neon">Último (${day(last.date)}): ${setsText(last.sets)}</p>${last.note ? `<p class="mut">${esc(last.note)}</p>` : ''}
        <details><summary class="mut">Histórico (${h.length})</summary>${h.slice().reverse().map(x => `<p class="mut">${day(x.date)}: ${setsText(x.sets)}</p>`).join('')}</details>` : '<p class="mut">Primeiro registro deste exercício.</p>'}
        <div class="set mut"><span></span><span>Peso (kg)</span><span>Repetições</span><span></span></div>
        ${e.sets.map((s, j) => `<div class="set"><b>${j + 1}</b>
          <input inputmode="decimal" aria-label="Peso em kg" value="${esc(s.kg)}" data-f="kg" data-i="${i}" data-j="${j}">
          <input inputmode="numeric" aria-label="Repetições" value="${esc(s.r)}" data-f="r" data-i="${i}" data-j="${j}">
          <button class="${s.done ? 'on' : ''}" aria-label="Concluir série" aria-pressed="${s.done}" data-a="done" data-i="${i}" data-j="${j}">✓</button></div>`).join('')}
        <label>Tempo de descanso entre séries<select data-f="rest" data-i="${i}">${[...new Set([...RESTS, +e.rest])].map(r => `<option value="${r}" ${r == e.rest ? 'selected' : ''}>${r} segundos</option>`).join('')}</select></label>
        <label>Observações<textarea data-f="note" data-i="${i}">${esc(e.note)}</textarea></label></section>`;
      }).join('') +
      `<label>Observações do treino<textarea data-f="wnote">${esc(a.note)}</textarea></label>
      <button class="primary big" data-a="review">Finalizar treino</button><button class="big danger" data-a="discard">Descartar treino</button>`;
  },
  input(el) {
    const { f, i, j } = el.dataset, a = S.active;
    if (f === 'wnote') a.note = el.value;
    else if (j !== undefined) a.ex[i].sets[j][f] = f === 'r' ? Math.round(num(el.value)) : num(el.value);
    else a.ex[i][f] = f === 'rest' ? +el.value : el.value;
    this.save();
  },
  summary() {
    const a = S.active, ex = a.ex.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
    if (!ex.length) return alert('Conclua ao menos uma série antes de finalizar.');
    const s = { ...a, ex, end: new Date().toISOString() }, prev = S.sessions.filter(x => x.letter === a.letter).pop(), pr = records(s, S.sessions);
    const diff = (n, u) => `${n > 0 ? '+' : ''}${fmt(n)} ${u}`;
    render(`<h1>Resumo do treino ${a.letter}</h1><p class="mut">${new Date(a.start).toLocaleString('pt-BR')}</p>
      <div class="grid"><div class="card"><b>${minutes(s)} min</b>duração</div><div class="card"><b>${ex.length}</b>exercícios</div>
      <div class="card"><b>${setCount(s)}</b>séries</div><div class="card"><b>${fmt(volume(s))} kg</b>volume</div></div>
      ${ex.map(e => `<div class="card"><h3>${esc(e.name)}</h3><p>${setsText(e.sets)}</p></div>`).join('')}
      <h2>Comparação com o último treino ${a.letter}</h2><div class="card">${prev ? `Em ${day(prev.start)}. Volume: ${diff(volume(s) - volume(prev), 'kg')}. Séries: ${diff(setCount(s) - setCount(prev), '')}. Duração: ${diff(minutes(s) - minutes(prev), 'min')}.` : 'Ainda não há treino anterior para comparar.'}</div>
      <h2>Recordes pessoais</h2><div class="card">${pr.length ? pr.map(r => `<p class="neon">${esc(r)}</p>`).join('') : 'Nenhum recorde novo neste treino.'}</div>
      <button class="primary big" data-a="confirm">Confirmar finalização</button><button class="big" data-a="back">Voltar ao treino</button>`);
    scrollTo(0, 0);
  },
  async confirm() {
    if (this.busy || !S.active) return;
    this.busy = true;
    try {
      S.active.peso = S.settings.peso; // o peso do dia fica gravado no treino
      await DB.finish(S.active);
      await load();
      Timer.draw();
      go('home');
      celebrate();
    } catch (e) { alert('Não foi possível salvar: ' + e.message); }
    this.busy = false;
  },
  plansView() {
    const l = S.tab, p = S.plans[l];
    const seg = `<h1>Treinos</h1><div class="row seg">${[['fichas', 'Minhas fichas'], ['packs', 'Pacotes']].map(([k, t]) => `<button class="${S.sub === k ? 'primary' : ''}" data-a="sub" data-id="${k}">${t}</button>`).join('')}</div>`;
    if (S.sub === 'packs') return seg + Packs.view();return seg + `<div class="track">${DB.LETTERS.map(x => `<button style="flex:1" class="${x === l ? 'primary' : ''}" data-a="tab" data-l="${x}">Treino ${x}</button>`).join('')}</div>
      <label>Nome da ficha<input data-p="name" value="${esc(p.name)}"></label>
      ${p.ex.map((e, i) => `<section class="card">${[['name', 'Exercício'], ['muscles', 'Grupo muscular']].map(([k, t]) => `<label>${t}<input data-p="${k}" data-i="${i}" value="${esc(e[k])}"></label>`).join('')}
        <div class="row" style="flex-wrap:nowrap">${[['sets', 'Séries'], ['reps', 'Reps'], ['kg', 'Carga (kg)'], ['rest', 'Descanso (s)']].map(([k, t]) => `<label>${t}<input inputmode="decimal" data-p="${k}" data-i="${i}" value="${esc(e[k])}"></label>`).join('')}</div>
        <div class="row"><button data-a="up" data-i="${i}">Subir</button><button class="danger" data-a="delEx" data-i="${i}">Remover exercício</button></div></section>`).join('')}
      <button class="big" data-a="addEx">Adicionar exercício</button>
      <p class="mut">Alterações salvas automaticamente. O histórico não muda. Um treino já em andamento mantém a ficha com que começou.</p>`;
  },
  planInput(el) {
    const { p: k, i } = el.dataset, plan = S.plans[S.tab];
    if (i === undefined) plan.name = el.value;
    else plan.ex[i][k] = k === 'name' || k === 'muscles' ? el.value : k === 'sets' ? Math.min(20, Math.max(1, Math.round(num(el.value)))) : num(el.value);
    DB.set('plans', S.plans);
  }
};

const Timer = {
  audio: null,
  unlock() { // o Safari só libera som depois de um toque
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) { this.audio ||= new C(); this.audio.resume(); }
  },
  start(sec) { S.active.timer = { end: Date.now() + sec * 1000, left: null }; Workouts.save(); this.draw(); },
  left: t => Math.max(0, Math.ceil((t.left ?? t.end - Date.now()) / 1000)),
  act(a) {
    const t = S.active?.timer;
    if (!t) return;
    if (a === 'skip') S.active.timer = null;
    if (a === 'add') t.left != null ? t.left += 15000 : t.end += 15000;
    if (a === 'pause') {
      if (t.left != null) { t.end = Date.now() + t.left; t.left = null; }
      else t.left = Math.max(0, t.end - Date.now());
    }
    Workouts.save(); this.draw();
  },
  draw() {
    const box = document.getElementById('timer'), t = S.active?.timer;
    box.hidden = !t;
    if (!t) return;
    const s = this.left(t);
    box.innerHTML = `<p style="margin:0 0 4px"><strong>⏱ Tempo de descanso</strong> <span class="mut">faça a próxima série quando zerar</span></p><div class="row between" style="margin:0"><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>
      <button data-t="pause">${t.left != null ? 'Continuar' : 'Pausar'}</button><button data-t="add">+15 s</button><button data-t="skip">Pular</button></div>
      <div class="row" style="margin:6px 0 0"><span class="mut">Reiniciar com:</span>${RESTS.map(r => `<button data-sec="${r}">${r}s</button>`).join('')}</div>`;
  },
  tick() {
    const t = S.active?.timer;
    if (!t || t.left != null) return;
    if (Date.now() >= t.end) {
      S.active.timer = null; Workouts.save(); this.draw();
      if (this.audio) { const o = this.audio.createOscillator(); o.frequency.value = 880; o.connect(this.audio.destination); o.start(); o.stop(this.audio.currentTime + .6); }
    } else { const b = document.querySelector('#timer b'), s = this.left(t); if (b) b.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  }
};

// chuva de confete ao concluir um treino
function celebrate() {
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360} 100% 60%);animation-delay:${Math.random() * .6}s`;
    document.body.append(c);
    setTimeout(() => c.remove(), 3200);
  }
}
