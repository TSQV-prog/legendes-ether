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
      const css = `#lgx{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:radial-gradient(circle at 30% 0%,#5b2bb8,#140a2e 70%);font-family:Nunito,system-ui,sans-serif;color:#fff;overflow:auto}
#lgx .bx{width:min(420px,100%);background:#0b0720cc;border:1px solid #ffd27a55;border-radius:18px;padding:16px 18px;box-shadow:0 10px 40px #0008}
#lgx h2{margin:0 0 4px;font-size:22px}#lgx p{margin:0 0 10px;color:#cfc3f5;font-size:14px;font-weight:700}
#lgx input{width:100%;box-sizing:border-box;font-size:16px;padding:10px 12px;margin:4px 0;border-radius:10px;border:1px solid #ffffff33;background:#ffffff12;color:#fff}
#lgx button{width:100%;font:inherit;font-weight:900;font-size:16px;padding:11px;border:0;border-radius:12px;margin-top:8px;cursor:pointer}
#lgx .p{background:linear-gradient(#ff7eb3,#e0457b);color:#fff}#lgx .g{background:#ffffff14;color:#fff}#lgx .l{background:none;color:#cfe0ffaa;text-decoration:underline;font-size:14px}
#lgx .m{min-height:20px;margin-top:8px;font-size:14px;font-weight:800;color:#ffd84d}#lgx .row{display:flex;gap:8px}`;
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      const d = document.createElement('div'); d.id = 'lgx';
      d.innerHTML = `<div class="bx"><h2>⚔️ Légendes d'Éther</h2><p>Connecte-toi pour retrouver ta partie sur tous tes appareils et jouer les défis en famille.</p>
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
