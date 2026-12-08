/* Légendes d'Éther : connexion et sauvegarde en ligne (Supabase).
   Remplace l'API de l'artifact Claude (claude.use('db'|'user')) quand le jeu
   est hébergé ailleurs. Chargé avant le script principal. */
(function () {
  if (window.claude && window.claude.use) return; // dans Claude : on garde l'API d'origine
  const CFG = window.SUPA_CFG || {};
  if (!CFG.url || !CFG.key) return;

  let sbP = null, sessP = null, offline = false;
  const sb = () => sbP || (sbP = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm')
    .then(m => m.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'ether_auth' } })));

  /* ---------- écran de connexion ---------- */
  function loginUI(client) {
    return new Promise(resolve => {
      const css = `#lgx{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:flex-end;padding:max(14px,env(safe-area-inset-top)) max(4vw,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:#0a0614;font-family:Nunito,system-ui,sans-serif;color:#fff;overflow:auto}
#lgx .kv{position:fixed;inset:0;background:#0a0614 url(bg/login_a.webp) center/cover no-repeat;animation:lgz 30s ease-in-out infinite alternate}
#lgx .kv::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0a061400 45%,#0a061444 75%,#0a061488),linear-gradient(#0a061466,#0a061400 30%,#0a061400 60%,#0a0614cc)}
@keyframes lgz{from{transform:scale(1.02)}to{transform:scale(1.12) translate(-1.5%,1%)}}
#lgx .em{position:fixed;inset:0;pointer-events:none;overflow:hidden}#lgx .em i{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:#ffb547;box-shadow:0 0 8px 2px #ff7a1a;animation:lge linear infinite}
@keyframes lge{0%{transform:translate(0,0);opacity:0}10%{opacity:1}100%{transform:translate(40px,-105vh);opacity:0}}
#lgx .lg{position:fixed;left:0;right:0;top:max(10px,env(safe-area-inset-top));text-align:center;pointer-events:none}
#lgx .lg h1{margin:0;font-family:Cinzel,serif;font-weight:900;font-size:clamp(30px,6.4vw,62px);letter-spacing:2px;line-height:1;background:linear-gradient(#fff6d0,#ffd36a 45%,#c98a14);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #3a1600) drop-shadow(0 0 18px #ff9a1a88)}
#lgx .lg small{display:block;margin-top:4px;font-family:Cinzel,serif;font-weight:700;font-size:clamp(11px,1.6vw,15px);letter-spacing:5px;color:#ffe9b0;text-shadow:0 2px 6px #000}
#lgx .bx{position:relative;width:min(320px,100%);margin-top:clamp(40px,10vh,90px);padding:22px 30px;background:radial-gradient(ellipse at center,#0a0614d9 0%,#0a0614b0 45%,#0a061400 72%);text-align:center}
#lgx .bx::before,#lgx .bx::after{content:'';position:absolute;left:12%;right:12%;height:1px;background:linear-gradient(90deg,transparent,#ffd27acc,transparent)}#lgx .bx::before{top:10px}#lgx .bx::after{bottom:10px}
#lgx h2{margin:0 0 4px;font-family:Cinzel,serif;font-size:19px;color:#ffe08a;text-shadow:0 2px 6px #000,0 0 14px #ff9a1a66}#lgx p{margin:0 0 10px;color:#efe6ff;font-size:13.5px;font-weight:700;text-shadow:0 1px 4px #000}
#lgx input{width:100%;box-sizing:border-box;font-size:16px;padding:10px 12px;margin:4px 0;border-radius:10px;border:0;border-bottom:1.5px solid #ffd27a88;background:linear-gradient(90deg,#00000000,#0000008c 15%,#0000008c 85%,#00000000);color:#fff;text-align:center}#lgx input::placeholder{color:#e8dcffaa}#lgx input:focus{outline:none;border-bottom-color:#ffe08a;background:linear-gradient(90deg,#00000000,#000000b0 15%,#000000b0 85%,#00000000)}
#lgx button{width:100%;font:inherit;font-weight:900;font-size:16px;padding:11px;border:0;border-radius:12px;margin-top:8px;cursor:pointer}
#lgx .p{background:linear-gradient(#ffe066,#ff9a1a);color:#3a1600;box-shadow:0 4px 0 #b55a00,0 0 18px #ffb03a66;text-transform:uppercase;letter-spacing:1px}#lgx .p:active{transform:translateY(2px);box-shadow:0 2px 0 #b55a00}
#lgx .g{background:none;color:#ffe9b0;border:1px solid #ffd27a77;text-shadow:0 1px 4px #000}#lgx .l{background:none;color:#f0e8ffcc;text-shadow:0 1px 4px #000;text-decoration:underline;font-size:13px}
#lgx .m{min-height:0;margin-top:6px;text-shadow:0 1px 4px #000;font-size:14px;font-weight:800;color:#ffd84d}#lgx .row{display:flex;gap:8px}
@media (max-aspect-ratio:1/1){#lgx{justify-content:center;align-items:flex-end}#lgx .kv{background-position:38% center}#lgx .kv::after{background:linear-gradient(#0a061466,#0a061400 25%,#0a061400 45%,#0a0614f0 75%)}#lgx .bx{margin-top:0}}
@media (max-height:440px){#lgx{align-items:flex-end}#lgx .bx{width:min(270px,100%);padding:14px 22px}#lgx h2{font-size:15px}#lgx .l{font-size:11.5px;margin-top:4px}#lgx p{display:none}#lgx input{padding:7px 10px;margin:3px 0}#lgx button{padding:8px;margin-top:6px}#lgx .lg{text-align:left;left:4vw}}
@media (prefers-reduced-motion:reduce){#lgx .kv,#lgx .em i{animation:none}}`;
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      const d = document.createElement('div'); d.id = 'lgx';
      d.innerHTML = `<div class="kv"></div><div class="em">${Array.from({length:22},(_,i)=>`<i style="left:${(i*37)%100}%;animation-duration:${6+(i*7)%9}s;animation-delay:-${(i*13)%11}s;transform:scale(${.5+(i%4)*.3})"></i>`).join('')}</div><div class="lg"><h1>Légendes d'Éther</h1><small>LE RÉVEIL DES HÉROS</small></div><div class="bx"><h2>Bienvenue, héros</h2><p>Connecte-toi pour retrouver ta partie sur tous tes appareils et jouer les défis en famille.</p>
<input id="lgn" placeholder="Prénom (affiché aux autres joueurs)" autocomplete="nickname" style="display:none">
<input id="lge" type="email" placeholder="E-mail" autocomplete="email">
<input id="lgp" type="password" placeholder="Mot de passe (6 caractères min.)" autocomplete="current-password">
<button class="p" id="lgok">Se connecter</button>
<button class="g" id="lgsw">Créer un compte</button>
<div class="m" id="lgm"></div>
<button class="l" id="lgoff">Jouer sans compte (sauvegarde sur cet appareil seulement)</button></div>`;
      document.body.appendChild(d);
      const $ = id => d.querySelector('#' + id), msg = t => { $('lgm').textContent = t };
      let mode = 'in';
      const setMode = m => { mode = m; $('lgn').style.display = m === 'up' ? '' : 'none'; $('lgok').textContent = m === 'up' ? 'Créer mon compte' : 'Se connecter'; $('lgsw').textContent = m === 'up' ? "J'ai déjà un compte" : 'Créer un compte'; $('lgp').autocomplete = m === 'up' ? 'new-password' : 'current-password'; msg('') };
      $('lgsw').onclick = () => setMode(mode === 'up' ? 'in' : 'up');
      $('lgoff').onclick = () => { offline = true; d.remove(); resolve(null) };
      $('lgok').onclick = async () => {
        const email = $('lge').value.trim(), password = $('lgp').value, name = $('lgn').value.trim();
        if (!email || password.length < 6) { msg('E-mail et mot de passe (6 caractères min.) requis'); return }
        if (mode === 'up' && !name) { msg('Indique ton prénom'); return }
        $('lgok').disabled = true; msg('Un instant…');
        try {
          let r;
          if (mode === 'up') {
            r = await client.auth.signUp({ email, password, options: { data: { name } } });
            if (r.error) throw r.error;
            if (!r.data.session) { msg('Compte créé ! Ouvre le lien reçu par e-mail, puis reviens te connecter.'); setMode('in'); $('lgok').disabled = false; return }
          } else {
            r = await client.auth.signInWithPassword({ email, password });
            if (r.error) throw r.error;
          }
          d.remove(); resolve(r.data.session);
        } catch (e) {
          const t = String(e && e.message || e);
          msg(/Invalid login/i.test(t) ? 'E-mail ou mot de passe incorrect' : /confirm/i.test(t) ? "Confirme d'abord ton e-mail (lien reçu)" : /registered/i.test(t) ? 'Ce compte existe déjà : connecte-toi' : 'Erreur : ' + t);
          $('lgok').disabled = false;
        }
      };
    });
  }

  function session() {
    return sessP || (sessP = (async () => {
      let client; try { client = await sb() } catch (e) { return null }
      const { data } = await client.auth.getSession();
      let s = data.session;
      if (!s) {
        if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));
        s = await loginUI(client);
      }
      if (s) {
        const name = (s.user.user_metadata && s.user.user_metadata.name) || '';
        if (name) client.from('profiles').upsert({ id: s.user.id, name }).then(() => {}, () => {});
      }
      return s;
    })());
  }

  /* ---------- base de données façon « documents » ---------- */
  const snapOf = (path, row) => ({ id: path.split('/').pop(), exists: !!row, data: () => row ? row.data : undefined, metadata: { fromCache: false } });
  let chanN = 0;
  function listen(client, filter, refresh) {
    const ch = client.channel('ch' + (++chanN) + '_' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs', filter }, () => refresh())
      .subscribe();
    return () => client.removeChannel(ch);
  }
  function makeDb(client) {
    const doc = path => ({
      async get() { const { data, error } = await client.from('docs').select('data').eq('path', path).maybeSingle(); if (error) throw error; return snapOf(path, data) },
      async set(d) { const { error } = await client.from('docs').upsert({ path, data: d, updated_at: new Date().toISOString() }); if (error) throw error },
      async update(p) { const s = await this.get(); await this.set(Object.assign({}, s.exists ? s.data() : {}, p)) },
      async acquire() { return { acquired: true } },
      onSnapshot(cb, err) {
        const refresh = () => this.get().then(cb, e => err && err(e));
        refresh(); return listen(client, 'path=eq.' + path, refresh);
      }
    });
    const coll = name => {
      const get = async () => {
        const { data, error } = await client.from('docs').select('path,data').eq('coll', name); if (error) throw error;
        const docs = (data || []).filter(r => r.path.split('/').length === 2).map(r => snapOf(r.path, r));
        return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f), metadata: { fromCache: false } };
      };
      return { get, onSnapshot(cb, err) { const refresh = () => get().then(cb, e => err && err(e)); refresh(); return listen(client, 'coll=eq.' + name, refresh) } };
    };
    return { doc, collection: coll };
  }
  function makeUser(client, s) {
    return {
      async id() { return s.user.id },
      async can() { return true },
      async isOwner() { const { data } = await client.from('admins').select('id').eq('id', s.user.id).maybeSingle(); return !!data },
      async profiles(ids) { const { data } = await client.from('profiles').select('id,name').in('id', ids); const o = {}; (data || []).forEach(r => o[r.id] = { name: r.name }); return o }
    };
  }

  window.claude = {
    async use(what) {
      const s = await session(); if (!s || offline) return null;
      const client = await sb();
      if (what === 'db') return makeDb(client);
      if (what === 'user') return makeUser(client, s);
      return null;
    },
    async signOut() { try { (await sb()).auth.signOut() } catch (e) {} try { localStorage.removeItem('ether_auth') } catch (e) {} location.reload() }
  };
})();
