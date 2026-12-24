// Persistência em IndexedDB e regra de rotação A → B → C
const DB = (() => {
  let db;
  const LETTERS = ['A', 'B', 'C'];
  const next = l => LETTERS[(LETTERS.indexOf(l) + 1) % 3];
  const open = (name = 'academia-abc') => new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('sessions', { keyPath: 'id' }); };
    r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); ok(); };
    r.onerror = () => no(r.error);
  });
  // executa fn dentro de uma transação e resolve só depois de gravada
  const tx = (stores, mode, fn) => new Promise((ok, no) => {
    const t = db.transaction(stores, mode), req = fn(t);
    t.oncomplete = () => ok(req && req.result);
    t.onerror = t.onabort = () => no(t.error);
  });
  const get = k => tx('kv', 'readonly', t => t.objectStore('kv').get(k));
  const set = (k, v) => tx('kv', 'readwrite', t => { t.objectStore('kv').put(v, k); });
  const sessions = async () => (await tx('sessions', 'readonly', t => t.objectStore('sessions').getAll()))
    .sort((a, b) => a.start.localeCompare(b.start));
  // salva o treino, avança a sequência e limpa o andamento numa única transação
  async function finish(a, end = new Date().toISOString()) {
    const ex = a.ex.map(e => ({ ...e, sets: e.sets.filter(s => s.done) })).filter(e => e.sets.length);
    if (!ex.length) throw new Error('Conclua ao menos uma série antes de finalizar.');
    const s = { id: a.id, letter: a.letter, name: a.name, start: a.start, end, note: a.note || '', peso: a.peso, ex };
    await tx(['kv', 'sessions'], 'readwrite', t => {
      t.objectStore('sessions').put(s);
      t.objectStore('kv').put(next(a.letter), 'next');
      t.objectStore('kv').delete('active');
    });
    return s;
  }
  // zera histórico e treino em andamento; fichas, pacotes e tema ficam
  const wipe = () => tx(['kv', 'sessions'], 'readwrite', t => {
    t.objectStore('sessions').clear();
    t.objectStore('kv').delete('active');
    t.objectStore('kv').put('A', 'next');
  });
  const exportData = async () => ({ app: 'academia-abc', version: 1, exported: new Date().toISOString(),
    plans: await get('plans'), next: await get('next'), active: await get('active') || null, packs: await get('packs') || [], settings: await get('settings') || {}, sessions: await sessions() });
  // importar mescla o histórico: nenhum registro existente é apagado
  async function importData(d) {
    const okSession = s => s && s.id && LETTERS.includes(s.letter) && typeof s.start === 'string' && Array.isArray(s.ex) && s.ex.every(e => Array.isArray(e.sets));
    if (!d || d.app !== 'academia-abc' || !LETTERS.every(l => Array.isArray(d.plans?.[l]?.ex)) || !LETTERS.includes(d.next) || !Array.isArray(d.sessions) || !d.sessions.every(okSession))
      throw new Error('Arquivo de backup inválido.');
    await tx(['kv', 'sessions'], 'readwrite', t => {
      const kv = t.objectStore('kv');
      d.sessions.forEach(s => t.objectStore('sessions').put(s));
      kv.put(d.plans, 'plans'); kv.put(d.next, 'next');
      if (Array.isArray(d.packs)) kv.put(d.packs.map(cleanPack), 'packs');
      if (d.settings) kv.put(d.settings, 'settings');
      if (d.active) kv.put(d.active, 'active'); else kv.delete('active');
    });
  }
  return { LETTERS, next, open, get, set, sessions, finish, wipe, exportData, importData };
})();
