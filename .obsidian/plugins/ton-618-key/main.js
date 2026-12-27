const { Plugin, Modal, Notice, MarkdownView, requestUrl } = require('obsidian');
const PUBLIQUE = '1hb02nf2OkWLhUz0WKktSec9MRhtyrTTTb7syngldbk', ADRESSE = 'https://ton618-vault.ton618-377922.workers.dev', DEBUT = 'TON618-';
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

const sha = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', x)), texte8 = t => new TextEncoder().encode(t);
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

async function installation() { // numéro au hasard gardé par Obsidian, hors du coffre : rien sur le PC
  let c = localStorage.getItem('ton618-installation');
  if (!/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/.test(c || '')) { const o = new Uint8Array(10); crypto.getRandomValues(o); o[9] = (await sha(o.slice(0, 9)))[0]; let n = 0n, t = ''; for (const x of o) n = n * 256n + BigInt(x); for (let i = 0; i < 16; i++) { t = ALPHA[Number(n % 32n)] + t; n /= 32n; } c = t.match(/.{4}/g).join('-'); localStorage.setItem('ton618-installation', c); }
  let n = 0n; for (const x of c.replace(/-/g, '')) n = n * 32n + BigInt(ALPHA.indexOf(x)); const o = new Uint8Array(10); for (let i = 9; i >= 0; i--) { o[i] = Number(n % 256n); n /= 256n; } return { octets: o, code: c };
}
const ERREURS = { invalid: 'This key is not valid. Copy the whole key and try again.', used: 'This key was already used. Press Reset key on Discord to get a new one.', replaced: 'This key was replaced by a reset. Use your new key from Discord.' };
async function demande(route, corps) { return JSON.parse((await requestUrl({ url: ADRESSE + route, method: 'POST', contentType: 'application/json', body: JSON.stringify(corps) })).text); }
async function signe(p, s) { // vrai si le vendeur a signé ces octets
  const k = b64(PUBLIQUE); try { return await crypto.subtle.verify('Ed25519', await crypto.subtle.importKey('raw', k, 'Ed25519', false, ['verify']), s, p); }
  catch { const C = require('crypto'); return C.verify(null, p, C.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), k]), format: 'der', type: 'spki' }), s); }
}
const hex = o => [...o].map(x => x.toString(16).padStart(2, '0')).join(''), empreinte = async o => hex((await sha(o)).slice(0, 8));
async function lit(texte, pc) { // vérifie le jeton d'activation, puis rend la clé du contenu
  const t = texte.replace(/\s+/g, ''), faux = { erreur: 'This key is not valid. Copy the whole key and try again.' }; if (!t.startsWith(DEBUT)) return faux;
  let o; try { o = b64(t.slice(DEBUT.length)); } catch { return faux; }
  if (o.length !== 108 || o[0] !== 2) return faux; const p = o.slice(0, 44), ok = await signe(p, o.slice(44));
  if (!ok) return faux; if (p.slice(34).some((x, i) => x !== pc.octets[i])) return { erreur: ERREURS.used };
  const m = await sha(new Uint8Array([...texte8('ton618-key'), ...pc.octets]));
  return { id: [...p.slice(1, 6)].map(x => x.toString(16).padStart(2, '0')).join(''), date: new DataView(p.buffer).getUint32(14), contenu: p.slice(18, 34).map((x, i) => x ^ m[i]), cle: t };
}
async function ouvre(paquet, cle) { // paquet = 12 octets de départ + contenu chiffré et compressé
  const o = new Uint8Array(paquet), k = await crypto.subtle.importKey('raw', cle, 'AES-GCM', false, ['decrypt']);
  const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(0, 12) }, k, o.slice(12));
  const d = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(d.buffer).getUint32(0), liste = JSON.parse(new TextDecoder().decode(d.slice(4, 4 + n))); let i = 4 + n;
  const F = liste.map(([chemin, taille]) => { const f = [chemin, d.slice(i, i + taille)]; i += taille; return f; });
  if (F.some(([c]) => c.startsWith('/') || /[\\:]/.test(c) || c.split('/').includes('..'))) throw new Error('The vault file is damaged.');
  return { version: Number(new TextDecoder().decode(F.find(f => f[0] === '@version')[1])), F: F.filter(f => f[0] !== '@version') };
}
class Ecran extends Modal {
  constructor(p, bloque) { super(p.app); this.p = p; this.bloque = bloque; }
  onOpen() {
    const c = this.contentEl; this.modalEl.addClass('ton-cle'); this.titleEl.setText('Unlock your vault');
    if (this.bloque) c.createEl('p', { cls: 'ton-cle-etat erreur', text: 'This vault needs a new key. The last one was reset, or it is active in another Obsidian.' });
    c.createEl('p', { text: 'Paste the key you received on Discord. To see it again, open How to buy and press My license.' });
    const z = c.createEl('textarea', { attr: { placeholder: 'TON618-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', 'aria-label': 'Your key', spellcheck: 'false', rows: '2' } });
    const e = c.createEl('p', { cls: 'ton-cle-etat', attr: { role: 'status' } }), b = c.createEl('button', { cls: 'mod-cta', text: 'Unlock' });
    const va = async () => {
      if (b.disabled || !z.value.trim()) return; b.disabled = true; e.removeClass('erreur'); e.setText('Checking your key…');
      try { const r = await this.p.active(z.value); await this.p.deverrouille(r, (i, n) => e.setText(`Opening the vault… ${i} of ${n} files`)); this.close(); }
      catch (x) { console.error('TON 618 Key', x); e.addClass('erreur'); e.setText(x.name === 'OperationError' ? 'This key was made for another version of the vault.' : x.message); b.disabled = false; }
    };
    b.onclick = va; z.onkeydown = x => { if (x.key === 'Enter') { x.preventDefault(); va(); } }; setTimeout(() => z.focus(), 50);
  }
  onClose() { this.contentEl.empty(); }
}
const LIBRES = ['README.md'], ECRITURES = ['create', 'createBinary', 'createFolder', 'modify', 'modifyBinary', 'append', 'process', 'rename', 'delete', 'trash', 'copy'];
module.exports = class extends Plugin {
  async onload() {
    this.etat = await this.loadData() || {}; this.pc = await installation(); const r = this.etat.cle ? await lit(this.etat.cle, this.pc) : null;
    this.ouvert = !!r && !r.erreur && !this.etat.retire; if (this.ouvert) this.cle = r;
    this.addCommand({ id: 'unlock', name: 'Enter my key', checkCallback: v => { if (this.ouvert) return false; if (!v) this.ecran(); return true; } });
    this.addCommand({ id: 'update', name: 'Check for vault updates', checkCallback: v => { if (!this.ouvert) return false; if (!v) this.miseAJour(true); return true; } });
    if (this.ouvert) { this.verrou(); this.app.workspace.onLayoutReady(async () => { this.lecture(); await this.range(); await this.miseAJour(); }); this.registerInterval(window.setInterval(() => this.miseAJour(), 10 * 60e3)); return; }
    this.addRibbonIcon('key-round', 'Enter my key', () => this.ouvert ? new Notice('This vault is already unlocked.') : this.ecran());
    this.app.workspace.onLayoutReady(() => this.ferme()); // coffre neuf, copié ailleurs ou clé remplacée
  }
  ecran() { new Ecran(this, !!this.etat.cle).open(); }
  async active(cle) { // utilise la clé : possible une seule fois
    if (!ADRESSE) throw new Error('Activation is not open yet.'); let d; try { d = await demande('/activate', { cle, installation: this.pc.code }); } catch { throw new Error('Could not reach the activation service. Check your connection and try again.'); }
    if (!d.jeton) throw new Error(ERREURS[d.erreur] || ERREURS.invalid); const r = await lit(d.jeton, this.pc); if (r.erreur) throw new Error(r.erreur); return r;
  }
  async ferme() { if (this.etat.cle) await this.app.plugins.disablePlugin('ton-618'); this.ecran(); }

  // ----- Lecture seule
  verrou() {
    const V = this.app.vault, dit = () => { if (Date.now() - (this.vu || 0) > 4000) { this.vu = Date.now(); new Notice('This vault is read-only. New content arrives with updates.'); } };
    for (const n of ECRITURES) { const avant = V[n]; if (typeof avant !== 'function') continue; V[n] = async () => { dit(); throw new Error('This vault is read-only.'); }; this.register(() => { V[n] = avant; }); }
    const plus = () => { clearTimeout(this.att); this.att = setTimeout(() => this.range(), 1500); };
    this.app.workspace.onLayoutReady(() => { for (const e of ['create', 'modify', 'delete', 'rename']) this.registerEvent(V.on(e, plus)); });
    for (const e of ['layout-change', 'active-leaf-change', 'file-open']) this.registerEvent(this.app.workspace.on(e, () => this.lecture()));
  }
  lecture() { this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof MarkdownView && l.view.getMode() !== 'preview') { const e = l.getViewState(); e.state = { ...e.state, mode: 'preview' }; l.setViewState(e); } }); }
  async paquet() { return ouvre(await this.app.vault.adapter.readBinary(this.manifest.dir + '/vault.ton'), this.cle.contenu); }
  async ecrit(c, x) { const a = this.app.vault.adapter, d = c.split('/').slice(0, -1); for (let i = 1; i <= d.length; i++) { const p = d.slice(0, i).join('/'); if (!await a.exists(p)) await a.mkdir(p); } await a.writeBinary(c, x.slice().buffer); }
  async range() { // sort les fichiers ajoutés et remet les notes changées
    if (this.occupe || !this.ouvert) return; this.occupe = true;
    try {
      const L = this.etat.fichiers, a = this.app.vault.adapter, fs = require('fs'), path = require('path'), racine = a.getBasePath(), casses = new Set(), sortis = []; const conf = this.app.vault.configDir + '/';
      const vus = new Set(); const va = async d => { const r = await a.list(d || '/'); for (const f of r.files) if (!f.split('/').some(x => x.startsWith('.'))) vus.add(f); for (const x of r.folders) if (!x.split('/').pop().startsWith('.')) await va(x); }; await va('');
      for (const f of vus) if (!L[f]) { if (!LIBRES.includes(f)) sortis.push(f); } else if (await empreinte(new Uint8Array(await a.readBinary(f))) !== L[f]) casses.add(f);
      for (const f of Object.keys(L)) if (!f.startsWith(conf) && !vus.has(f)) casses.add(f);
      if (sortis.length) {
        const vers = racine + ' - my files'; for (const f of sortis) { let c = path.join(vers, f), i = 1; const e = path.extname(f); while (fs.existsSync(c)) c = path.join(vers, f.slice(0, f.length - e.length) + ` (${++i})` + e); fs.mkdirSync(path.dirname(c), { recursive: true }); fs.renameSync(path.join(racine, f), c); }
        new Notice(`This vault is read-only. ${sortis.length} added file${sortis.length > 1 ? 's were' : ' was'} moved to the folder "${path.basename(vers)}", next to the vault.`, 10000);
      }
      if (casses.size) { const { F } = await this.paquet(); for (const [c, x] of F) if (casses.has(c)) await this.ecrit(c, x); }
    } catch (e) { console.error('TON 618 Key', e); } finally { this.occupe = false; }
  }

  // ----- Mises à jour
  async derniere() { // fiche signée par le vendeur, ou null si injoignable
    if (!ADRESSE) return null; const j = JSON.parse((await requestUrl({ url: `${ADRESSE}/version.json?t=${Date.now()}` })).text); if (!await signe(texte8(j.corps), b64(j.signature))) throw new Error('Update signature refused.'); return JSON.parse(j.corps);
  }
  async miseAJour(dit) {
    if (this.maj) return; this.maj = true;
    try {
      if (ADRESSE && (await demande('/check', { jeton: this.cle.cle })).bon === false) { this.etat.retire = true; await this.saveData(this.etat); this.ouvert = false; return await this.ferme(); }
      const d = await this.derniere(); if (!d) { if (dit) new Notice('Updates are not available yet.'); return; }
      if (d.version <= this.etat.version) { if (dit) new Notice('Your vault is up to date.'); return; }
      new Notice('New vault update. Downloading…'); const o = (await requestUrl({ url: `${ADRESSE}/${d.fichier}` })).arrayBuffer; if (hex(await sha(o)) !== d.empreinte) throw new Error('The update is damaged.');
      const p = await ouvre(o, this.cle.contenu); while (this.occupe) await sleep(200); this.occupe = true;
      try { await this.pose(p, () => {}); await this.app.vault.adapter.writeBinary(this.manifest.dir + '/vault.ton', o); } finally { this.occupe = false; }
      new Notice('Vault updated. Reloading…'); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1500);
    } catch (e) { console.warn('TON 618 Key', e.message); if (dit) new Notice('Could not check for updates. Try again later.'); } finally { this.maj = false; }
  }
  async pose({ version, F }, dit) { // écrit ce qui a changé et retire ce qui n'est plus vendu
    const a = this.app.vault.adapter, avant = this.etat.fichiers || {}, L = {}; let n = 0;
    for (const [c, x] of F) { L[c] = await empreinte(x); if (avant[c] !== L[c] || !await a.exists(c)) await this.ecrit(c, x); if (++n % 25 === 0 || n === F.length) dit(n, F.length); }
    for (const c of Object.keys(avant)) if (!L[c] && await a.exists(c)) await a.remove(c);
    Object.assign(this.etat, { version, fichiers: L }); await this.saveData(this.etat);
  }
  async deverrouille(r, dit) {
    const a = this.app.vault.adapter, f = this.manifest.dir + '/vault.ton'; if (!await a.exists(f)) throw new Error('The file vault.ton is missing. Download the vault again.');
    const p = await ouvre(await a.readBinary(f), r.contenu), noms = new Set(p.F.map(x => x[0]));
    if (!this.etat.cle && this.app.vault.getFiles().some(x => !noms.has(x.path) && !LIBRES.includes(x.path))) throw new Error('This folder already has other notes. Open the vault folder you downloaded, without adding anything to it.');
    await this.pose(p, dit); Object.assign(this.etat, { cle: r.cle, licence: r.id, le: new Date().toISOString() }); delete this.etat.retire; await this.saveData(this.etat);
    new Notice('Vault unlocked. Reloading…'); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1200);
  }
};
