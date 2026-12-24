// Ajustes (perfil, tema) e pacotes de treino
const THEMES = { red: 'Vermelho', vice: 'Vice', green: 'Verde neon' };

// copia só os campos esperados de um pacote; cargas pessoais não vão junto
const cleanPack = p => {
  if (!p || !DB.LETTERS.every(l => Array.isArray(p.plans?.[l]?.ex))) throw new Error('Arquivo de pacote inválido.');
  const int = (v, min, max, d) => Math.min(max, Math.max(min, Math.round(num(v)) || d));
  return { app: 'academia-pack', id: uid(), name: String(p.name || 'Pacote').slice(0, 60),
    plans: Object.fromEntries(DB.LETTERS.map(l => [l, { name: String(p.plans[l].name || 'Treino ' + l),
      ex: p.plans[l].ex.map(e => ({ id: e.id ? String(e.id) : uid(), name: String(e.name || 'Exercício'), muscles: String(e.muscles || ''),
        sets: int(e.sets, 1, 20, 3), reps: int(e.reps, 1, 200, 10), kg: 0, rest: int(e.rest, 5, 600, 60) })) }])) };
};

const Packs = {
  all: () => [{ id: 'hipertrofia', name: 'Hipertrofia', plans: defaultPlans() }, ...S.packs],
  sig: plans => JSON.stringify(DB.LETTERS.map(l => plans[l].ex.map(e => [e.name, +e.sets, +e.reps]))),
  view() {
    const now = this.sig(S.plans), list = this.all(), used = list.find(p => this.sig(p.plans) === now);
    return `<div class="card hero"><p class="mut">Em uso agora</p><h2 style="margin:0">${used ? esc(used.name) : 'Fichas personalizadas'}</h2></div>
      <h2>Escolher um pacote</h2>${list.map(p => `<section class="card"><div class="row between"><h3>${esc(p.name)}</h3>${p === used ? '<span class="neon">✓ Em uso</span>' : ''}</div>
      ${DB.LETTERS.map(l => `<p class="mut"><strong class="neon">${l}</strong> ${esc(p.plans[l].name)} (${p.plans[l].ex.length} exercícios)</p>`).join('')}
      <div class="row">${p === used ? '' : `<button class="primary" data-a="usePack" data-id="${esc(p.id)}">Usar este</button>`}
      <button data-a="sharePack" data-id="${esc(p.id)}">Compartilhar</button>${p.id === 'hipertrofia' ? '' : `<button class="danger" data-a="delPack" data-id="${esc(p.id)}">Excluir</button>`}</div></section>`).join('')}
      <h2>Salvar o meu</h2><div class="card"><label>Nome do pacote<input id="packName" placeholder="Ex.: Força"></label><button data-a="savePack">Salvar fichas atuais</button></div>
      <h2>Recebi um pacote</h2><div class="card"><label>Escolha o arquivo que te enviaram<input type="file" id="packFile" accept=".json,application/json"></label></div>`;
  },
  async add(p) { S.packs.push(cleanPack(p)); await DB.set('packs', S.packs); },
  async act(a, id) {
    const p = this.all().find(x => x.id === id);
    if (a === 'sharePack') return History.download(`pacote-${p.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`, JSON.stringify(cleanPack(p)), 'application/json');
    if (a === 'savePack') {
      const name = document.getElementById('packName').value.trim();
      if (!name) return alert('Digite um nome para o pacote.');
      await this.add({ name, plans: S.plans });
    }
    if (a === 'usePack') {
      if (!confirm(`Usar o pacote "${p.name}"? As fichas A, B e C atuais serão substituídas. Se quiser guardá-las, salve-as como pacote antes.`)) return;
      S.plans = cleanPack(p).plans; await DB.set('plans', S.plans);
    }
    if (a === 'delPack') {
      if (!confirm(`Excluir o pacote "${p.name}"?`)) return;
      S.packs = S.packs.filter(x => x.id !== id); await DB.set('packs', S.packs);
    }
    go('plans', true);
  },
  async importFile(file) {
    try { await this.add(JSON.parse(await file.text())); go('plans', true); alert('Pacote importado. Toque em "Usar" para aplicar.'); }
    catch (e) { alert('Falha ao importar: ' + e.message); }
  }
};

const Settings = {
  logo() { return { vice: 'assets/icons/logo-vice.png', green: 'assets/icons/logo-green.png' }[S.settings.theme] || 'assets/icons/icon-512.png'; },
  apply() { document.documentElement.dataset.theme = THEMES[S.settings.theme] ? S.settings.theme : 'red'; },
  save() { this.apply(); return DB.set('settings', S.settings); },
  view: () => `<h1>Ajustes</h1>    <h2>Peso, altura e calorias</h2><label>Sua altura (cm)<input data-g="altura" inputmode="decimal" value="${esc(S.settings.altura || '')}"></label><label>Seu peso (kg)<input data-g="peso" inputmode="decimal" value="${esc(S.settings.peso || '')}"></label>
    <label>Intensidade do treino<select data-g="met"><option value="3.5">Moderada (8 a 15 repetições)</option><option value="6" ${S.settings.met === '6' ? 'selected' : ''}>Pesada (esforço vigoroso)</option></select></label>
    <h2>Tema</h2>${Object.entries(THEMES).map(([k, n]) => `<button class="item ${document.documentElement.dataset.theme === k ? 'primary' : ''}" data-a="theme" data-id="${k}">${n}</button>`).join('')}
    <h2>Seu perfil</h2><label>Nome<input data-c="nome" maxlength="50" value="${esc(Perfil.data.nome)}"></label>
    <h2>Avisos</h2><div class="card mut"><p>Calorias, 1RM e IMC são estimativas e não substituem um profissional de saúde ou de educação física.</p><p>Seus dados ficam neste aparelho e não são enviados ao criador do app. O GitHub, que hospeda o site, pode registrar dados de acesso, como o IP.</p><p>Código sob licença MIT. O nome GYM Tweaker e a logo J não estão incluídos na licença.</p></div>
    <h2>Histórico</h2><p class="mut">Apaga os treinos e volta a sequência para o A. Se quiser guardar, exporte um backup antes em Histórico.</p><button class="big danger" data-a="wipe">Zerar histórico</button>`
};

