// Contas locais: cada usuário tem seu PIN e seu próprio banco de dados neste aparelho
const Auth = {
  user: null,
  users() { try { return JSON.parse(localStorage.getItem('academia-users')) || []; } catch { return []; } },
  async hash(pin, salt) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pin));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  },
  // contas publicadas no repositório (o site só consegue ler este arquivo)
  async shared() {
    try { const d = await (await fetch('users.json', { cache: 'no-store' })).json(); return d.filter(u => u.user && u.salt && u.hash); } catch { return []; }
  },
  // gera o users.json com as contas já publicadas mais as deste aparelho
  async publish() {
    const all = await this.shared();
    this.users().forEach(u => { if (!all.some(x => x.user.toLowerCase() === u.user.toLowerCase())) all.push({ user: u.user, salt: u.salt, hash: u.hash }); });
    this.file = JSON.stringify(all, null, 2);
    await History.download('users.json', this.file, 'application/json');
  },
  // resolve quando houver alguém autenticado
  async start() {
    const users = this.users(), saved = users.find(u => u.db === sessionStorage.getItem('academia-session'));
    if (saved) { this.user = saved; return saved; }
    const known = users.length || (await this.shared()).length;
    return new Promise(done => this.screen(known ? 'login' : 'signup', done));
  },
  screen(mode, done) {
    const box = document.getElementById('lock'), signup = mode === 'signup';
    box.hidden = false;
    box.innerHTML = `<div class="auth"><div class="brand">GYM <span>Tweaker</span></div><h1>${signup ? 'Criar conta' : 'Entrar'}</h1>
      <p class="mut">${signup ? 'Os treinos ficam salvos neste aparelho. Se esquecer o PIN não há recuperação.' : 'Bom te ver de volta.'}</p>
      <label>Usuário<input id="user" maxlength="30" autocomplete="off" autocapitalize="words" value="${signup ? '' : esc(this.users()[0]?.user)}"></label>
      <label>PIN (4 a 8 números)<input id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>
      ${signup ? '<label>Repita o PIN<input id="pin2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label>' : ''}
      <button class="primary big" id="enter">${signup ? 'Cadastrar' : 'Entrar'}</button><p id="msg" class="neon" role="alert"></p>
      <button class="big" id="swap">${signup ? 'Já tenho conta' : 'Criar nova conta'}</button></div>`;
    const $ = id => document.getElementById(id), fail = m => { $('msg').textContent = m; };
    $('swap').onclick = () => this.screen(signup ? 'login' : 'signup', done);
    $('enter').onclick = async () => {
      const name = $('user').value.trim(), pin = $('pin').value, users = this.users();
      const match = x => x.user.toLowerCase() === name.toLowerCase();
      let u = users.find(match);
      const remote = u ? null : (await this.shared()).find(match);
      if (signup) {
        if (!name) return fail('Digite um nome de usuário.');
        if (u || remote) return fail('Esse usuário já existe.');
        if (!/^\d{4,8}$/.test(pin)) return fail('O PIN precisa ter de 4 a 8 números.');
        if (pin !== $('pin2').value) return fail('Os PINs não são iguais.');
        // a primeira conta herda os treinos salvos antes de existir login
        const db = users.length ? 'academia-abc-' + uid() : 'academia-abc';
        if (!users.length) {
          await DB.open(db);
          const old = await DB.get('pin');
          if (old && await this.hash(pin, old.salt) !== old.hash) return fail('Use o mesmo PIN que você já tinha ativado.');
        }
        const salt = uid();
        u = { user: name, salt, hash: await this.hash(pin, salt), db };
        localStorage.setItem('academia-users', JSON.stringify([...users, u]));
      } else {
        const found = u || remote;
        if (!found || await this.hash(pin, found.salt) !== found.hash) return fail('Usuário ou PIN incorreto.');
        if (!u) { // conta do users.json entrando pela primeira vez neste aparelho
          u = { user: found.user, salt: found.salt, hash: found.hash, db: users.length ? 'academia-abc-' + uid() : 'academia-abc' };
          localStorage.setItem('academia-users', JSON.stringify([...users, u]));
        }
      }
      sessionStorage.setItem('academia-session', u.db);
      this.user = u; box.hidden = true; box.innerHTML = '';
      done(u);
    };
  },
  logout() { sessionStorage.removeItem('academia-session'); location.reload(); }
};
// pede o login de novo depois de 10 minutos fora do app
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (Auth.user && hiddenAt && Date.now() - hiddenAt > 600000) Auth.logout();
});
