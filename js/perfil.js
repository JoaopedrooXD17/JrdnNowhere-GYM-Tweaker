// Perfil local: só o nome, guardados no localStorage deste navegador
const Perfil = {
  data: null,
  save(changes) {
    this.data = { ...this.data, ...changes };
    localStorage.setItem('gym-perfil', JSON.stringify(this.data));
  },
  name() { return this.data.nome; },
  // resolve na hora se já houver registro; senão mostra a tela de primeiro acesso
  start() {
    try { this.data = JSON.parse(localStorage.getItem('gym-perfil')); } catch { this.data = null; }
    // registro feito na versão anterior: o apelido vira o nome
    if (this.data?.apelido) { const { apelido, ...resto } = this.data; this.data = resto; this.save({ nome: apelido.trim() || resto.nome }); }
    if (this.data?.nome) return Promise.resolve(this.data);
    // quem usava o sistema antigo continua com o mesmo histórico
    let db = 'academia-abc';
    try {
      const old = JSON.parse(localStorage.getItem('academia-users')) || [];
      db = (old.find(u => u.db === sessionStorage.getItem('academia-session')) || old[0])?.db || db;
    } catch {}
    return new Promise(done => {
      const box = document.getElementById('lock');
      box.hidden = false;
      box.innerHTML = `<div class="auth"><img class="logo grande" src="assets/icons/icon-512.png" alt=""><div class="brand">GYM <span>Tweaker</span></div><h1>Bora começar</h1>
        <p class="mut">Seus dados ficam só neste navegador.</p>
        <label>Nome<input id="nome" maxlength="50" autocomplete="off" autocapitalize="words"></label>
        <button class="primary big" id="enter">Entrar</button><p id="msg" class="neon" role="alert"></p></div>`;
      document.getElementById('enter').onclick = () => {
        const nome = document.getElementById('nome').value.trim();
        if (!nome) return void (document.getElementById('msg').textContent = 'Digite seu nome.');
        this.save({ nome, db });
        localStorage.removeItem('academia-users');
        box.hidden = true; box.innerHTML = '';
        done(this.data);
      };
    });
  }
};
