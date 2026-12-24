// Histórico, detalhes e backup
const History = {
  view() {
    const list = S.sessions.slice().reverse();
    return `<h1>Histórico</h1>${list.length ? list.map(s => `<button class="item" data-a="open" data-id="${esc(s.id)}"><b>${day(s.start)}, treino ${s.letter}</b><br><span class="mut">${esc(s.name)}. ${minutes(s)} min, ${setCount(s)} séries, ${fmt(volume(s))} kg</span></button>`).join('') : '<p class="mut">Nenhum treino registrado. Finalize o primeiro para vê-lo aqui.</p>'}
      <h2>Backup dos dados</h2><p class="mut">Seus dados ficam só neste aparelho. Exporte um backup com frequência.</p>
      <div class="row"><button class="primary" data-a="json">Exportar JSON</button><button data-a="csv">Exportar CSV</button></div>
      <label>Importar backup JSON<input type="file" id="import" accept=".json,application/json"></label>`;
  },
  detail(id) {
    const s = S.sessions.find(x => x.id === id);
    render(`<button data-go="history">Voltar</button><h1>Treino ${s.letter}</h1>
      <p class="mut">${new Date(s.start).toLocaleString('pt-BR')}. ${esc(s.name)}</p><p>${minutes(s)} min, ${setCount(s)} séries, ${fmt(volume(s))} kg de volume</p>
      ${s.ex.map(e => `<div class="card"><h3>${esc(e.name)}</h3><table><tr><th>Série</th><th>Peso</th><th>Reps</th></tr>${e.sets.map((x, i) => `<tr><td>${i + 1}</td><td>${fmt(x.kg)} kg</td><td>${esc(x.r)}</td></tr>`).join('')}</table>
      <p class="mut">Descanso: ${esc(e.rest)} s</p>${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`).join('')}
      ${s.note ? `<div class="card">${esc(s.note)}</div>` : ''}`);
    scrollTo(0, 0);
  },
  async download(name, text, type) {
    const file = new File([text], name, { type });
    if (navigator.canShare?.({ files: [file] })) {
      try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  async json() { // dados já em memória para o Safari manter o toque válido ao compartilhar
    const data = { app: 'academia-abc', version: 1, exported: new Date().toISOString(), plans: S.plans, next: S.next, active: S.active || null, sessions: S.sessions, packs: S.packs, settings: S.settings };
    await this.download(`academia-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data), 'application/json');
  },
  csv() {
    const cell = v => `"${String(v ?? '').replace(/^(?=[=+\-@])/, "'").replace(/"/g, '""')}"`;
    const rows = [['Data', 'Hora', 'Treino', 'Duração (min)', 'Exercício', 'Série', 'Peso (kg)', 'Repetições', 'Obs. exercício', 'Obs. treino']];
    S.sessions.forEach(s => s.ex.forEach(e => e.sets.forEach((x, i) => rows.push([new Date(s.start).toLocaleDateString('pt-BR'), new Date(s.start).toLocaleTimeString('pt-BR'), s.letter, minutes(s), e.name, i + 1, String(x.kg).replace('.', ','), x.r, e.note, s.note]))));
    this.download('academia-historico.csv', '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n'), 'text/csv');
  },
  async importFile(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!confirm('Importar este backup? O histórico será mesclado. Fichas, próximo treino e treino em andamento serão os do arquivo.')) return;
      await DB.importData(data); await load(); go('home'); alert('Backup importado.');
    } catch (e) { alert('Falha ao importar: ' + e.message); }
  }
};
