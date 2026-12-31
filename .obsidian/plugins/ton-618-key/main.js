const { Plugin, Modal, Notice, MarkdownView, requestUrl, setIcon } = require('obsidian');
const PUBLIQUE = '1hb02nf2OkWLhUz0WKktSec9MRhtyrTTTb7syngldbk', ADRESSE = 'https://ton618-vault.ton618-377922.workers.dev', SERVEUR = 'https://discord.gg/j2gpm2B7XA', DEBUT = 'TON618-';
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

const enFr = () => document.body.hasClass('ton-fr') || !document.body.hasClass('ton-en') && localStorage.getItem('language') === 'fr', T = (en, fr) => enFr() ? fr : en; // la langue choisie dans le coffre, sinon celle d'Obsidian

const sha = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', x)), texte8 = t => new TextEncoder().encode(t);
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

async function installation() { // numéro au hasard gardé par Obsidian, hors du coffre : rien sur le PC
  let c = localStorage.getItem('ton618-installation');
  if (!/^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/.test(c || '')) { const o = new Uint8Array(10); crypto.getRandomValues(o); o[9] = (await sha(o.slice(0, 9)))[0]; let n = 0n, t = ''; for (const x of o) n = n * 256n + BigInt(x); for (let i = 0; i < 16; i++) { t = ALPHA[Number(n % 32n)] + t; n /= 32n; } c = t.match(/.{4}/g).join('-'); localStorage.setItem('ton618-installation', c); }
  let n = 0n; for (const x of c.replace(/-/g, '')) n = n * 32n + BigInt(ALPHA.indexOf(x)); const o = new Uint8Array(10); for (let i = 9; i >= 0; i--) { o[i] = Number(n % 256n); n /= 256n; } return { octets: o, code: c };
}
const ERREURS = {
  invalid: () => T('This key is not valid. Copy the whole key and try again.', "Cette clé n'est pas valable. Copie la clé en entier et réessaie."),
  used: () => T('This key was already used. Press Reset key on Discord to get a new one.', 'Cette clé a déjà servi. Appuie sur Reset key sur Discord pour en avoir une nouvelle.'),
  replaced: () => T('This key was replaced by a reset. Use your new key from Discord.', 'Cette clé a été remplacée. Utilise ta nouvelle clé, sur Discord.')
};
const NIVEAUX = { free: ['Free version', 'Version gratuite'], premium: ['Premium', 'Premium'], plus: ['Premium Plus', 'Premium Plus'] }, nomNiveau = n => T(...NIVEAUX[n] || NIVEAUX.plus);
async function demande(route, corps) { return JSON.parse((await requestUrl({ url: ADRESSE + route, method: 'POST', contentType: 'application/json', body: JSON.stringify(corps) })).text); }
async function signe(p, s) { // vrai si le vendeur a signé ces octets
  const k = b64(PUBLIQUE); try { return await crypto.subtle.verify('Ed25519', await crypto.subtle.importKey('raw', k, 'Ed25519', false, ['verify']), s, p); }
  catch { const C = require('crypto'); return C.verify(null, p, C.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), k]), format: 'der', type: 'spki' }), s); }
}
const hex = o => [...o].map(x => x.toString(16).padStart(2, '0')).join(''), empreinte = async o => hex((await sha(o)).slice(0, 8));
async function lit(texte, pc) { // vérifie le jeton d'activation, puis rend la clé du contenu
  const t = texte.replace(/\s+/g, ''), faux = { erreur: ERREURS.invalid() }; if (!t.startsWith(DEBUT)) return faux;
  let o; try { o = b64(t.slice(DEBUT.length)); } catch { return faux; }
  if (o.length !== 108 || o[0] !== 2) return faux; const p = o.slice(0, 44), ok = await signe(p, o.slice(44));
  if (!ok) return faux; if (p.slice(34).some((x, i) => x !== pc.octets[i])) return { erreur: ERREURS.used() };
  const m = await sha(new Uint8Array([...texte8('ton618-key'), ...pc.octets]));
  return { id: [...p.slice(1, 6)].map(x => x.toString(16).padStart(2, '0')).join(''), date: new DataView(p.buffer).getUint32(14), contenu: p.slice(18, 34).map((x, i) => x ^ m[i]), cle: t };
}
async function ouvre(paquet, cle, sansVersion) { // paquet = 12 octets de départ + contenu chiffré et compressé
  const o = new Uint8Array(paquet), k = await crypto.subtle.importKey('raw', cle, 'AES-GCM', false, ['decrypt']);
  const z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(0, 12) }, k, o.slice(12));
  const d = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(d.buffer).getUint32(0), liste = JSON.parse(new TextDecoder().decode(d.slice(4, 4 + n))); let i = 4 + n;
  const F = liste.map(([chemin, taille]) => { const f = [chemin, d.slice(i, i + taille)]; i += taille; return f; });
  if (F.some(([c]) => c.startsWith('/') || /[\\:]/.test(c) || c.split('/').includes('..'))) throw new Error('The vault file is damaged.');
  if (sansVersion) return { F }; return { version: Number(new TextDecoder().decode(F.find(f => f[0] === '@version')[1])), F: F.filter(f => f[0] !== '@version') };
}
/* La marque de licence : dans nos textes, chaque apostrophe est droite ou courbe selon la licence.
   Le choix dépend des mots autour, donc il reste lisible dans un extrait, un fichier renommé ou un copier-coller. */
const MARQUE = 1, APOSTROPHE = /(?<=\p{L})['’](?=\p{L})/gu;
const hache = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); return (a ^ a >>> 13) >>> 0; };
const nu = s => s.replace(/’/g, "'").replace(/[*_`>|[\]#]/g, '').replace(/\s+/g, ' ').toLowerCase();
const autour = (l, i) => nu(l.slice(0, i)).slice(-14) + "'" + nu(l.slice(i + 1)).slice(0, 14);
const choix = (id, c) => (hache(id + '|' + c) >>> 7 & 1) === 1; // vrai : apostrophe courbe
function marque(t, id) { // seulement entre %%en%% ou %%fr%% : le contenu des skills d'autres auteurs et le code ne changent pas
  let ici = 'all', code = false; if (!/^%%(en|fr)%%\s*$/m.test(t)) return t;
  return t.split('\n').map(l => {
    const m = l.match(/^%%(en|fr|all)%%\s*$/); if (m) { ici = m[1]; return l; } if (/^\s*(>\s*)*(```|~~~)/.test(l)) { code = !code; return l; } if (ici === 'all' || code || /^#|^(>\s*)+\[!/.test(l)) return l;
    const non = [...l.matchAll(/`[^`]*`|\[\[[^\]|]*|\]\([^)]*\)|https?:\/\/\S+|<[^>]*>/g)].map(x => [x.index, x.index + x[0].length]);
    return l.replace(APOSTROPHE, (x, i) => non.some(([a, b]) => i >= a && i < b) ? x : choix(id, autour(l, i)) ? '’' : "'");
  }).join('\n');
}
const marquee = (p, id) => { const d = new TextDecoder(), e = new TextEncoder(); p.F = p.F.map(([c, x]) => c.endsWith('.md') ? [c, e.encode(marque(d.decode(x), id))] : [c, x]); return p; }; // la copie porte la licence de son acheteur, comme le dit le README

class Ecran extends Modal {
  constructor(p, bloque) { super(p.app); this.p = p; this.bloque = bloque; this.fin = !bloque && p.etat.essaiCle; } // fin : la clé d'un ancien essai de quelques heures, qui ouvre maintenant la version gratuite
  onOpen() {
    const c = this.contentEl; this.modalEl.addClass('ton-cle'); this.titleEl.setText(this.fin ? T('The vault is now free to open', 'Le coffre est maintenant gratuit') : T('Unlock your vault', 'Ouvre ton coffre'));
    if (this.fin) c.createEl('p', { cls: 'ton-cle-fin', text: T('Good news: your trial key now opens the free version, with no time limit.', 'Bonne nouvelle : ta clé d’essai ouvre maintenant la version gratuite, sans limite de temps.') });
    if (this.bloque) c.createEl('p', { cls: 'ton-cle-etat erreur', text: T('This vault needs a new key. The last one was reset, or it is active in another Obsidian.', 'Ce coffre a besoin d’une nouvelle clé. La dernière a été remplacée, ou elle sert dans un autre Obsidian.') });
    if (!this.fin) c.createEl('p', { text: T('Paste the key you received on Discord. To see it again, open How to buy and press My license.', 'Colle la clé reçue sur Discord. Pour la revoir, ouvre How to buy et appuie sur My license.') });
    const z = c.createEl('textarea', { attr: { placeholder: 'TON618-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', 'aria-label': T('Your key', 'Ta clé'), spellcheck: 'false', rows: '2' } });
    const e = c.createEl('p', { cls: 'ton-cle-etat', attr: { role: 'status' } }), b = c.createEl('button', { cls: 'mod-cta', text: T('Unlock', 'Ouvrir') });
    const va = async () => {
      if (b.disabled || !z.value.trim()) return; b.disabled = true; e.removeClass('erreur'); e.setText(T('Checking your key…', 'Je vérifie ta clé…'));
      try { const r = await this.p.active(z.value); await this.p.deverrouille(r, (i, n) => e.setText(T(`Opening the vault… ${i} of ${n} files`, `J'ouvre le coffre… ${i} fichiers sur ${n}`))); this.close(); }
      catch (x) { console.error('TON 618 Key', x); e.addClass('erreur'); e.setText(x.name === 'OperationError' ? T('This key was made for another version of the vault.', 'Cette clé a été faite pour une autre version du coffre.') : x.message); b.disabled = false; }
    };
    if (this.fin) { const place = createDiv('ton-cle-boutons'); z.before(place); place.createEl('button', { cls: 'mod-cta', text: T('Continue for free', 'Continuer gratuitement') }).onclick = () => { z.value = this.fin; va(); }; }
    if (SERVEUR.startsWith('https://')) { // pas encore de clé : le serveur Discord s'ouvre dans le navigateur
      const d = c.createDiv('ton-cle-discord'), t = d.createDiv(); t.createEl('strong', { text: this.bloque ? T('Need your new key?', 'Besoin de ta nouvelle clé ?') : this.fin ? T('Our Discord server', 'Notre serveur Discord') : T('Get your free key', 'Prends ta clé gratuite') });
      if (this.bloque || this.fin) t.createDiv({ text: T('Everything happens there.', 'Tout se passe là-bas.') });
      else { const o = t.createEl('ol'); for (const x of enFr() ? ['Rejoins notre serveur Discord.', 'Ouvre le salon #free-access.', 'Appuie sur le bouton Free access.', 'Colle ta clé ici.'] : ['Join our Discord server.', 'Open the #free-access channel.', 'Press the Free access button.', 'Paste your key here.']) o.createEl('li', { text: x }); }
      const l = d.createEl('a', { cls: 'ton-cle-rejoindre', href: SERVEUR, attr: { target: '_blank', rel: 'noopener', title: SERVEUR } }); setIcon(l.createSpan(), 'message-circle'); l.createSpan({ text: T('Join the server', 'Rejoindre le serveur') });
    }
    b.onclick = va; z.onkeydown = x => { if (x.key === 'Enter') { x.preventDefault(); va(); } }; setTimeout(() => z.focus(), 50);
  }
  onClose() { this.contentEl.empty(); }
}
class Offre extends Modal { // version gratuite ou Premium : ce que la personne a, et comment avoir plus de notes
  constructor(p) { super(p.app); this.p = p; }
  onOpen() {
    const c = this.contentEl, N = this.p.tailles || {}, LIRE = this.p.lire || {}, n = this.p.etat.niveau, nb = k => (N[k] || 0).toLocaleString(enFr() ? 'fr' : 'en'); this.modalEl.addClass('ton-cle'); this.titleEl.setText(n === 'free' ? T('You have the free version', 'Tu as la version gratuite') : T(`You have ${nomNiveau(n)}`, `Tu as ${nomNiveau(n)}`));
    c.createEl('p', { text: n === 'free' ? T('No time limit. You have all the skills, all the guides and every update.', 'Sans limite de temps. Tu as tous les skills, tous les guides et chaque mise à jour.') : T('You have all the skills, all the guides and every update.', 'Tu as tous les skills, tous les guides et chaque mise à jour.') });
    if (N.plus) { const u = c.createEl('ul'); for (const k of Object.keys(NIVEAUX)) { const l = u.createEl('li', { text: T(`${nomNiveau(k)}: ${nb(k)} library notes, ${LIRE[k] ? `${LIRE[k].toLocaleString('en')} opened every 24 hours` : 'no reading limit'}`, `${nomNiveau(k)} : ${nb(k)} notes de bibliothèque, ${LIRE[k] ? `${LIRE[k].toLocaleString('fr')} ouvertes par 24 heures` : 'sans limite de lecture'}`) }); if (k === n) l.createEl('strong', { text: T(' (yours)', ' (la tienne)') }); } }
    c.createEl('p', { cls: 'ton-cle-etat', text: T('Want more notes? Open #how-to-buy on our Discord server. Your key stays the same. After the payment, press Check now: Claude can read the new notes right away.', 'Tu veux plus de notes ? Ouvre #how-to-buy sur notre serveur Discord. Ta clé reste la même. Après le paiement, appuie sur Vérifier : Claude peut lire les nouvelles notes tout de suite.') });
    const z = c.createDiv('ton-cle-boutons'); if (SERVEUR.startsWith('https://')) z.createEl('a', { cls: 'ton-cle-rejoindre', href: SERVEUR, text: T('Open Discord', 'Ouvrir Discord'), attr: { target: '_blank', rel: 'noopener' } });
    const b = z.createEl('button', { text: T('Check now', 'Vérifier') }); b.onclick = () => { this.close(); this.p.demandeMaj(); };
  }
  onClose() { this.contentEl.empty(); }
}
class Nouveau extends Modal { // ce qui change, puis un seul bouton
  constructor(p, d) { super(p.app); this.p = p; this.d = d; }
  onOpen() {
    const c = this.contentEl, L = this.d.nouveau?.[enFr() ? 'fr' : 'en'] || []; this.modalEl.addClass('ton-cle'); this.titleEl.setText(T('A new version is ready', 'Une nouvelle version est prête'));
    if (L.length) { c.createEl('p', { text: T('What is new:', 'Ce qui change :') }); const u = c.createEl('ul'); L.forEach(x => u.createEl('li', { text: x })); }
    c.createEl('p', { cls: 'ton-cle-etat', text: T('Your language, your settings and your saved requests stay the same. Obsidian reloads at the end.', 'Ta langue, tes réglages et tes demandes gardées ne changent pas. Obsidian se recharge à la fin.') });
    const z = c.createDiv('ton-cle-boutons'), b = z.createEl('button', { cls: 'mod-cta', text: T('Update now', 'Mettre à jour') }), a = z.createEl('button', { text: T('Later', 'Plus tard') }); a.onclick = () => this.close(); b.onclick = () => { this.close(); this.p.installe(); }; setTimeout(() => b.focus(), 50);
  }
  onClose() { this.contentEl.empty(); }
}
const HEURE = 3600e3, SYSTEME = /^(\.DS_Store|\._.*|desktop\.ini|Thumbs\.db)$/i; // fichiers que l'ordinateur pose tout seul
const BIB = '08 - Library/', PLUS = [BIB, '07 - Images/'], enPlus = c => PLUS.some(d => c.startsWith(d)),  LIBRES = ['README.md'], ECRITURES = ['create', 'createBinary', 'createFolder', 'modify', 'modifyBinary', 'append', 'process', 'rename', 'delete', 'trash', 'copy'];
const Cle = class extends Plugin {
  async onload() {
    this.etat = await this.loadData() || {}; this.pc = await installation(); const r = this.etat.cle ? await lit(this.etat.cle, this.pc) : null;
    this.ouvert = !!r && !r.erreur && !this.etat.retire; if (this.ouvert) this.cle = r; if (this.etat.essai) { this.etat.essaiCle = this.etat.essai.cle; } // un ancien essai encore en cours
    this.addCommand({ id: 'unlock', name: T('Enter my key', 'Entrer ma clé'), checkCallback: v => { if (this.ouvert) return false; if (!v) this.ecran(); return true; } });
    this.addCommand({ id: 'update', name: T('Update the vault', 'Mettre à jour le coffre'), checkCallback: v => { if (!this.ouvert) return false; if (!v) this.demandeMaj(); return true; } });
    if (this.ouvert) {
      this.verrou(); this.app.workspace.onLayoutReady(async () => { this.lecture(); this.bouton(); this.direct(this.etat.cle.replace(/\s+/g, '')); await this.remarque(); await this.caches(); await this.range(); await this.controle(); });
      this.registerInterval(window.setInterval(() => this.controle(), HEURE)); this.registerInterval(window.setInterval(() => this.regarde(), 10 * 60e3)); // la clé : une requête par heure. La version : un fichier public, qui ne compte pas
      this.registerInterval(window.setInterval(() => this.caches(), 2 * 60e3)); this.registerDomEvent(window, 'focus', () => this.caches()); document.body.addClass('ton-lecture'); this.register(() => document.body.removeClass('ton-lecture')); this.registerEvent(this.app.workspace.on('layout-change', () => this.bouton())); this.registerEvent(this.app.workspace.on('ton-618:langue', () => this.bouton())); this.register(() => document.querySelector('.ton-maj')?.remove()); return;
    }
    this.addRibbonIcon('key-round', T('Enter my key', 'Entrer ma clé'), () => this.ouvert ? new Notice(T('This vault is already unlocked.', 'Ce coffre est déjà ouvert.')) : this.ecran());
    this.app.workspace.onLayoutReady(() => this.ferme()); // coffre neuf, copié ailleurs ou clé remplacée
  }
  direct(passe) { // une connexion ouverte pendant que le coffre l'est : elle sert seulement à compter les coffres ouverts. Sans elle, tout marche pareil
    let w, att, rate = 0, vu = 0, fini = false; const va = () => {
      clearTimeout(att); if (fini || w && w.readyState < 2) return; try { w = new WebSocket(ADRESSE.replace(/^http/, 'ws') + '/direct', ['ton618-vault', passe]); } catch { return; } const moi = w; vu = Date.now();
      moi.onopen = () => { rate = 0; vu = Date.now(); }; moi.onmessage = () => { vu = Date.now(); }; moi.onclose = () => { if (!fini && moi === w) att = setTimeout(va, Math.min(5e3 * 2 ** rate++, HEURE) * (1 + Math.random())); };
    };
    const n = window.setInterval(() => { if (w?.readyState !== 1) return; if (Date.now() - vu > 5 * 60e3) { const v = w; w = null; v.close(); va(); } else w.send('p'); }, 2 * 60e3), retour = () => { rate = 0; va(); };
    window.addEventListener('online', retour); this.coupe = () => { fini = true; clearTimeout(att); clearInterval(n); window.removeEventListener('online', retour); w?.close(); }; this.register(this.coupe); va();
  }
  ecran() { new Ecran(this, !!this.etat.cle).open(); }

  vierge(noms) { if (!this.etat.cle && !this.etat.essai && this.app.vault.getFiles().some(x => !noms.has(x.path) && !LIBRES.includes(x.path))) throw new Error(T('This folder already has other notes. Open the vault folder you downloaded, without adding anything to it.', "Ce dossier contient déjà d'autres notes. Ouvre le dossier du coffre téléchargé, sans rien y ajouter.")); }
  async active(cle) { // utilise la clé : possible une seule fois
    if (!ADRESSE) throw new Error(T('Activation is not open yet.', "L'activation n'est pas encore ouverte.")); let d; try { d = await demande('/activate', { cle, installation: this.pc.code }); } catch { throw new Error(T('Could not reach the activation service. Check your connection and try again.', 'Le service ne répond pas. Vérifie ta connexion et réessaie.')); }
    if (!d.jeton) throw new Error((ERREURS[d.erreur] || ERREURS.invalid)()); const r = await lit(d.jeton, this.pc); if (r.erreur) throw new Error(r.erreur); return r;
  }
  async ferme() { if (this.etat.cle || this.etat.essai) await this.app.plugins.disablePlugin('ton-618'); this.ecran(); }

  // ----- Lecture seule
  verrou() {
    const V = this.app.vault, dit = () => { if (Date.now() - (this.vu || 0) > 4000) { this.vu = Date.now(); new Notice(T('Adding or changing anything in this vault is not allowed. New content only comes with the official updates.', 'Il est interdit d’ajouter ou de changer quoi que ce soit dans ce coffre. Le nouveau contenu arrive seulement avec les mises à jour officielles.')); } };
    for (const n of ECRITURES) { const avant = V[n]; if (typeof avant !== 'function') continue; V[n] = async () => { dit(); throw new Error(T('This vault is read-only.', 'Ce coffre est en lecture seule.')); }; this.register(() => { V[n] = avant; }); }
    const plus = () => { clearTimeout(this.att); this.att = setTimeout(() => this.range(), 1500); };
    this.app.workspace.onLayoutReady(() => { for (const e of ['create', 'modify', 'delete', 'rename']) this.registerEvent(V.on(e, plus)); });
    for (const e of ['layout-change', 'active-leaf-change', 'file-open']) this.registerEvent(this.app.workspace.on(e, () => this.lecture()));
  }
  lecture() { this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof MarkdownView && l.view.getMode() !== 'preview') { const e = l.getViewState(); e.state = { ...e.state, mode: 'preview' }; l.setViewState(e); } }); }
  async paquet() { return marquee(await ouvre(await this.app.vault.adapter.readBinary(this.manifest.dir + '/vault.ton'), this.cle.contenu), this.cle.id); }
  async remarque() { // un coffre ouvert avant la marque la reçoit une seule fois
    if (this.etat.marque === MARQUE || this.occupe) return; this.occupe = true; try { await this.pose(await this.paquet(), () => {}); } catch (e) { console.error('TON 618 Key', e); } finally { this.occupe = false; }
  }
  async ecrit(c, x) { const a = this.app.vault.adapter, d = c.split('/').slice(0, -1); for (let i = 1; i <= d.length; i++) { const p = d.slice(0, i).join('/'); if (!await a.exists(p)) await a.mkdir(p); } await a.writeBinary(c, x.slice().buffer); }
  dehors(L) { // sort du coffre, sans jamais effacer : tout va dans le dossier voisin « … - my files »
    if (!L.length) return; const fs = require('fs'), path = require('path'), racine = this.app.vault.adapter.getBasePath(), vers = racine + ' - my files';
    for (const f of L) { const e = path.extname(f); let c = path.join(vers, f), i = 1; while (fs.existsSync(c)) c = path.join(vers, f.slice(0, f.length - e.length) + ` (${++i})` + e); fs.mkdirSync(path.dirname(c), { recursive: true }); fs.renameSync(path.join(racine, f), c); }
    new Notice(T(`Adding anything to this vault is not allowed. ${L.length} added item${L.length > 1 ? 's were' : ' was'} moved to the folder "${path.basename(vers)}", next to the vault.`, `Il est interdit d'ajouter quoi que ce soit dans ce coffre. ${L.length} élément${L.length > 1 ? 's ajoutés sont' : ' ajouté est'} maintenant dans le dossier « ${path.basename(vers)} », à côté du coffre.`), 10000);
  }
  async caches() { // dossiers cachés, autres plugins, thèmes et snippets : Obsidian ne les annonce pas. Tout se passe sur l'ordinateur, sans aucune requête
    if (this.occupe || !this.ouvert || !this.etat.fichiers) return; this.occupe = true;
    try {
      const fs = require('fs'), path = require('path'), racine = this.app.vault.adapter.getBasePath(), C = this.app.vault.configDir, L = this.etat.fichiers, X = [], va = d => { try { return fs.readdirSync(path.join(racine, d), { withFileTypes: true }).filter(e => !SYSTEME.test(e.name)); } catch { return []; } };
      for (const e of va('')) if (e.name.startsWith('.') && ![C, '.git', '.github', '.gitattributes', '.claude'].includes(e.name)) X.push(e.name);
      for (const e of va('.claude')) if (e.name !== 'settings.local.json' && L['.claude/' + e.name] === undefined) X.push('.claude/' + e.name); // les autorisations de Claude Code restent, rien d'autre
      for (const e of va('.github')) if (e.name !== 'ton618.jpg') X.push('.github/' + e.name);
      for (const e of va(C)) if (e.isDirectory() ? !['plugins', 'themes', 'snippets'].includes(e.name) : !/\.json$/.test(e.name)) X.push(`${C}/${e.name}`);
      for (const e of va(C + '/themes')) X.push(`${C}/themes/${e.name}`);
      for (const e of va(C + '/snippets')) if (L[`${C}/snippets/${e.name}`] === undefined) X.push(`${C}/snippets/${e.name}`);
      for (const e of va(C + '/plugins')) {
        const d = `${C}/plugins/${e.name}`; if (!['ton-618', 'ton-618-key'].includes(e.name)) { let id = e.name; try { id = JSON.parse(fs.readFileSync(path.join(racine, d, 'manifest.json'), 'utf8')).id || id; } catch {} try { await this.app.plugins.disablePluginAndSave(id); } catch {} X.push(d); continue; }
        for (const f of va(d)) if (L[`${d}/${f.name}`] === undefined && f.name !== 'data.json' && !(e.name === 'ton-618-key' && /^(vault|library-\d+)\.ton$/.test(f.name)) && !Object.keys(L).some(x => x.startsWith(`${d}/${f.name}/`))) X.push(`${d}/${f.name}`);
      }
      const regle = '.claude/settings.json'; let abime = false; if (L[regle]) try { abime = await empreinte(new Uint8Array(fs.readFileSync(path.join(racine, regle)))) !== L[regle]; } catch { abime = true; }
      if (abime) { const { F } = await this.paquet(), x = F.find(([c]) => c === regle); if (x) await this.ecrit(...x); } // le réglage qui interdit à Claude d'écrire revient tout de suite
      if (X.some(x => x.startsWith(C + '/themes/'))) try { this.app.customCss.setTheme(''); } catch {}
      this.dehors(X);
    } catch (e) { console.error('TON 618 Key', e); } finally { this.occupe = false; }
  }
  async range() { // sort les fichiers ajoutés et remet les notes changées
    if (this.occupe || !this.ouvert) return; this.occupe = true;
    try {
      const B = this.etat.biblio?.fichiers || {}, L = { ...this.etat.fichiers, ...B }, a = this.app.vault.adapter, fs = require('fs'), path = require('path'), racine = a.getBasePath(), casses = new Set(), sortis = []; const conf = this.app.vault.configDir + '/';
      const vus = new Set(); const va = async d => { const r = await a.list(d || '/'), pt = x => x.split('/').pop().startsWith('.'); for (const f of r.files) if (!pt(f)) vus.add(f); else if (d && !SYSTEME.test(f.split('/').pop())) sortis.push(f); for (const x of r.folders) if (!pt(x)) await va(x); else if (d && x !== '08 - Library/.notes') sortis.push(x); } // .notes : les notes en vrais fichiers, posées par le plugin du coffre pour Claude
     ; await va('');
      for (const f of vus) if (L[f] === undefined) { if (!LIBRES.includes(f) && !SYSTEME.test(f.split('/').pop()) && !(this.etat.biblioEnCours && enPlus(f))) sortis.push(f); } else if (B[f] !== undefined) { if (fs.statSync(path.join(racine, f)).size !== B[f]) casses.add(f); } else if (await empreinte(new Uint8Array(await a.readBinary(f))) !== L[f]) casses.add(f);
      for (const f of Object.keys(L)) if (!f.startsWith(conf) && !f.startsWith('.')) { if (!vus.has(f) && !SYSTEME.test(f.split('/').pop())) casses.add(f); } else if ((f.startsWith('.claude/') || /^(plugins|snippets)\//.test(f.slice(conf.length))) && f !== conf + 'plugins/ton-618/data.json') { const p = path.join(racine, f); if (!fs.existsSync(p) || await empreinte(new Uint8Array(fs.readFileSync(p))) !== L[f]) casses.add(f); }
      this.dehors(sortis);
      if ([...casses].some(c => B[c] === undefined)) { const { F } = await this.paquet(); for (const [c, x] of F) if (casses.has(c)) await this.ecrit(c, x); }
      const manque = [...casses].filter(c => B[c] !== undefined); if (manque.length) { let reste = new Set(manque); for (let i = 1; i <= this.etat.biblio.parties; i++) { const { F } = await this.partie(await a.readBinary(this.manifest.dir + `/library-${i}.ton`)); for (const [c, x] of F) if (casses.has(c)) { await this.ecrit(c, x); reste.delete(c); } }
        if (reste.size) { this.etat.biblio.empreinte = ''; await this.saveData(this.etat); } } // un paquet de la grande bibliothèque : il est repris au prochain contrôle, seul
      this.vides(racine);
    } catch (e) { console.error('TON 618 Key', e); } finally { this.occupe = false; }
  }

  vides(racine) { // retire les dossiers vides, comme ceux qui ont changé de nom ; un dossier qui contient quelque chose reste
    const fs = require('fs'), path = require('path'), va = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory() && e.name !== '.notes' && !(d === racine && e.name.startsWith('.'))) va(path.join(d, e.name)); if (d !== racine) try { fs.rmdirSync(d); } catch {} }; va(racine);
  }

  // ----- Mises à jour : le bouton en haut dit s'il y a du nouveau, et c'est l'acheteur qui décide
  bouton() {
    if (!this.ouvert) return;
    const z = document.querySelector('.mod-root .workspace-tabs.mod-top-right-space>.workspace-tab-header-container') || document.querySelector('.mod-root .workspace-tab-header-container'); if (!z) return; let b = document.querySelector('.ton-maj');
    if (!b) { b = createEl('button', { cls: 'ton-maj' }); b.onclick = () => !this.neuf && ['free', 'premium'].includes(this.etat.niveau) ? new Offre(this).open() : this.demandeMaj(); } const l = z.querySelector('.ton-langue') || z.querySelector('.workspace-tab-header-tab-list'); if (b.parentElement !== z || b.nextElementSibling !== l) z.insertBefore(b, l);
    const e = this.pose_ ? 'pose' : this.neuf ? 'neuf' : this.etat.niveau === 'free' ? 'gratuit' : 'ajour', n = { pose: this.pose_ || '', neuf: T('Update', 'Mettre à jour'), ajour: T('Up to date', 'À jour'), gratuit: nomNiveau('free') }[e], cle = e + n; if (b.dataset.cle === cle) return; b.dataset.cle = cle; b.dataset.etat = e; b.disabled = e === 'pose'; b.empty();
    setIcon(b.createSpan(), { pose: 'loader-circle', neuf: 'download', ajour: 'circle-check', gratuit: 'sparkles' }[e]); b.createSpan({ text: n }); b.setAttribute('aria-label', { pose: T('Update in progress', 'Mise à jour en cours'), neuf: T('A new version of the vault is ready', 'Une nouvelle version du coffre est prête'), gratuit: T('Your vault is up to date. Click to see your version.', 'Ton coffre est à jour. Clique pour voir ta version.'), ajour: T('Your vault is up to date. Click to check again.', 'Ton coffre est à jour. Clique pour vérifier encore.') }[e]);
  }
  async controle() { // la clé est-elle toujours bonne, et y a-t-il une nouvelle version ?
    if (this.maj) return; this.maj = true;
    try { const d = ADRESSE ? await demande('/check', { jeton: this.cle.cle }) : {}; if (d.bon === false) { this.etat.retire = true; await this.saveData(this.etat); this.ouvert = false; document.querySelector('.ton-maj')?.remove(); return await this.ferme(); } if (d.bon && d.biblio) await this.niveau(d); } catch (e) { console.warn('TON 618 Key', e.message); } finally { this.maj = false; }
    await this.regarde();
  }
  async niveau(d) { // la version de la licence et la clé de sa bibliothèque. Elle change quand la personne achète, sans nouvelle clé à coller
    const E = this.etat, avant = E.niveau; if (avant === d.niveau && E.clesBiblio?.[d.niveau] === d.biblio && E.lecture?.n === d.lecture?.n && E.lecture?.h === d.lecture?.h) return; E.niveau = d.niveau; E.lecture = d.lecture; setTimeout(() => this.app.plugins.plugins['ton-618']?.suisLecture?.(), 0); E.clesBiblio = { ...E.clesBiblio, [d.niveau]: d.biblio }; this.rates = 0; await this.saveData(E); this.bouton();
    if (avant && avant !== d.niveau) new Notice(T(`Your version is now ${nomNiveau(d.niveau)}. Claude can read the new notes right away.`, `Ta version est maintenant ${nomNiveau(d.niveau)}. Claude peut lire les nouvelles notes tout de suite.`), 10000);
  }
  offre() { new Offre(this).open(); }
  async regarde() { try { const d = await this.derniere(); if (d) this.neuf = d.version > this.etat.version ? d : null; this.bouton(); if (d?.niveaux) this.tailles = Object.fromEntries(Object.entries(d.niveaux).map(([k, x]) => [k, x.grande])), this.lire = Object.fromEntries(Object.entries(d.niveaux).map(([k, x]) => [k, x.lire])); const n = this.etat.niveau; if (d && !this.neuf && this.etat.clesBiblio?.[n]) this.biblio(d.niveaux?.[n]); return !!d; } catch (e) { console.warn('TON 618 Key', e.message); return false; } } // un fichier public : ne compte pas dans la limite de Cloudflare
  async demandeMaj() {
    if (this.pose_) return; let ok = true; if (!this.neuf) { await this.controle(); if (!this.ouvert) return; ok = !!this.tailles; } if (this.neuf) new Nouveau(this, this.neuf).open();
    else if (!this.pose_) new Notice(ok ? T('Your vault is up to date.', 'Ton coffre est à jour.') : T('Could not check for updates. Try again later.', 'Impossible de vérifier les mises à jour. Réessaie plus tard.'));
  }
  async derniere() { // fiche signée par le vendeur, ou null si injoignable
    if (!ADRESSE) return null; const j = JSON.parse((await requestUrl({ url: `${ADRESSE}/version.json?t=${Date.now()}` })).text); if (!await signe(texte8(j.corps), b64(j.signature))) throw new Error('Update signature refused.'); return JSON.parse(j.corps);
  }
  async installe() {
    const d = this.neuf; if (!d || this.pose_) return; const dit = x => { this.pose_ = x; this.bouton(); }; dit(T('Downloading…', 'Téléchargement…'));
    try {
      const o = (await requestUrl({ url: `${ADRESSE}/${d.fichier}` })).arrayBuffer; if (hex(await sha(o)) !== d.empreinte) throw new Error('The update is damaged.');
      const p = marquee(await ouvre(o, this.cle.contenu), this.cle.id); while (this.occupe) await sleep(200); this.occupe = true;
      try { await this.pose(p, (i, n) => dit(`${Math.round(i / n * 100)} %`)); await this.app.vault.adapter.writeBinary(this.manifest.dir + '/vault.ton', o); this.vides(this.app.vault.adapter.getBasePath()); } finally { this.occupe = false; }
      this.neuf = null; dit(T('Reloading…', 'Rechargement…')); new Notice(T('Vault updated. Reloading…', 'Coffre à jour. Rechargement…')); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1500);
    } catch (e) { console.warn('TON 618 Key', e.message); this.pose_ = null; this.bouton(); new Notice(T('The update did not work. Your vault has not lost anything. Try again later.', "La mise à jour n'a pas marché. Ton coffre n'a rien perdu. Réessaie plus tard."), 8000); }
  }
  // ----- La bibliothèque : d'autres paquets, trop gros pour le premier. Elle arrive toute seule, une fois le coffre à jour
  async partie(o) { // la clé du coffre pour les parties communes, sinon celle d'une version que cette licence a ou a eue
    let r, e; for (const k of [this.cle.contenu, ...Object.values(this.etat.clesBiblio || {}).reverse().map(b64)]) try { r = await ouvre(o, k, true); break; } catch (x) { e = x; } if (!r) throw e; const { F } = r; if (F.some(([c]) => !enPlus(c))) throw new Error('The library file is damaged.'); return marquee({ F }, this.cle.id); }
  async biblio(B) { // B.parties : { fichier, empreinte, gros? }. « gros » : [[chemin, taille]] d'un paquet de la grande bibliothèque ; il n'est pas gardé une deuxième fois sur le disque
    if (!B || this.etat.biblio?.empreinte === B.empreinte || this.pose_ || (this.rates || 0) > 2) return; const N = T('Library', 'Bibliothèque'), dit = x => { this.pose_ = `${N} ${x}`; this.bouton(); }; dit('…');
    const fs = require('fs'), path = require('path'), a = this.app.vault.adapter, racine = a.getBasePath(), ici = n => path.join(racine, this.manifest.dir, `library-${n}.ton`), ATT = 901; // library-901… : téléchargé, pas encore posé
    try {
      const G = new Map(), avant = this.etat.biblio?.fichiers || {}, memes = this.etat.biblio?.notes === B.notes, tailles = L => L.every(([c, n]) => avant[c] === n && fs.existsSync(path.join(racine, c)) && fs.statSync(path.join(racine, c)).size === n);
      for (let i = 1; fs.existsSync(ici(i)); i++) G.set(hex(await sha(fs.readFileSync(ici(i)))), i); // une partie déjà là n'est ni téléchargée ni réécrite
      const plan = B.parties.map((p, i) => ({ ...p, i, vieux: G.get(p.empreinte), pose: !!p.gros && [p.empreinte, p.ancien].some(e => e && (this.etat.biblio?.gros || []).includes(e)) && tailles(p.gros) }));
      // tout est téléchargé et contrôlé avant d'écrire la première note, une partie à la fois en mémoire
      for (const p of plan) if (!p.pose && !p.vieux) { dit(`${p.i + 1}/${plan.length}`); const f = ici(ATT + p.i); if (fs.existsSync(f) && hex(await sha(fs.readFileSync(f))) === p.empreinte) continue; const o = (await requestUrl({ url: `${ADRESSE}/${p.fichier}` })).arrayBuffer; if (hex(await sha(o)) !== p.empreinte) throw new Error('The library is damaged.'); await fs.promises.writeFile(f, new Uint8Array(o)); }
      while (this.occupe) await sleep(200); this.occupe = true;
      try {
        const L = {}, faits = new Set(); let n = 0; this.etat.biblioEnCours = true; await this.saveData(this.etat); const co = this.app.plugins.plugins['ton-618']; if (co) { co.arretePose = true; for (let k = 0; co.enPose && k < 40; k++) await sleep(150); co.gb?.ferme?.(); } // la page ouverte lâche les anciens paquets
        for (const p of plan) {
          if (p.pose) { for (const [c, t] of p.gros) L[c] = t; continue; }
          const { F } = await this.partie(fs.readFileSync(ici(p.vieux || ATT + p.i))); for (let i = 0; i < F.length; i += 40) {
            await Promise.all(F.slice(i, i + 40).map(async ([c, x]) => { const f = path.join(racine, c), d = path.dirname(f); if (!faits.has(d)) { fs.mkdirSync(d, { recursive: true }); faits.add(d); } if (!p.vieux || avant[c] !== x.length || !fs.existsSync(f)) await fs.promises.writeFile(f, x); L[c] = x.length; }));
            n += Math.min(40, F.length - i); if (i % 400 === 0) { dit(`${Math.round(n / B.fichiers * 100)} %`); await sleep(5); } // laisse Obsidian respirer
          }
        }
        const vieux = Object.keys(avant).filter(c => L[c] === undefined); for (let i = 0; i < vieux.length; i += 60) { await Promise.all(vieux.slice(i, i + 60).map(c => fs.promises.rm(path.join(racine, c), { force: true }))); if (i % 600 === 0) await sleep(5); }
        const petits = plan.filter(p => !p.gros); for (const p of petits) if (p.vieux) fs.renameSync(ici(p.vieux), ici(ATT + p.i)); for (let i = 1; fs.existsSync(ici(i)); i++) fs.rmSync(ici(i)); // rangées à nouveau de 1 à n
        for (let i = 1; i < 60; i++) if (![...petits.map(p => ATT + p.i)].includes(i)) fs.rmSync(ici(i), { force: true }); petits.forEach((p, k) => fs.renameSync(ici(ATT + p.i), ici(k + 1))); for (const p of plan) if (p.gros) fs.rmSync(ici(ATT + p.i), { force: true });
        this.etat.biblio = { empreinte: B.empreinte, parties: petits.length, gros: plan.filter(p => p.gros).map(p => p.empreinte), notes: B.notes, fichiers: L }; delete this.etat.biblioEnCours; await this.saveData(this.etat); this.vides(racine); const v = this.app.plugins.plugins['ton-618']; if (v) { v.gb = null; v.arretePose = false; if (vieux.length <= 2000) setTimeout(() => v.poseNotes?.(), 4000); v.app.workspace.getLeavesOfType('ton-accueil').forEach(l => l.view.remplit?.()); }
        if (vieux.length > 2000) setTimeout(() => this.app.commands.executeCommandById('app:reload'), 5000); // Obsidian mettrait plus d'une minute à oublier les anciens fichiers ; rouvrir prend deux secondes
      } finally { this.occupe = false; }
      this.rates = 0; new Notice(memes ? T('The library is up to date.', 'La bibliothèque est à jour.') : T(`The library is ready: ${(B.grande || B.notes).toLocaleString('en')} notes. Search them from the home page.`, `La bibliothèque est prête : ${(B.grande || B.notes).toLocaleString('fr')} notes. Cherche dedans depuis l'accueil.`), 12000);
    } catch (e) { this.rates = (this.rates || 0) + 1; console.warn('TON 618 Key', e.message); } finally { this.pose_ = null; this.bouton(); } // sinon, nouvel essai au prochain contrôle
  }
  async pose({ version, F }, dit) { // écrit ce qui a changé et retire ce qui n'est plus vendu
    const a = this.app.vault.adapter, avant = this.etat.fichiers || {}, L = {}; let n = 0;
    for (const [c, x] of F) { L[c] = await empreinte(x); if (avant[c] !== L[c] || !await a.exists(c)) await this.ecrit(c, x); if (++n % 25 === 0 || n === F.length) dit(n, F.length); }
    for (const c of Object.keys(avant)) if (!L[c] && await a.exists(c)) await a.remove(c);
    Object.assign(this.etat, { version, fichiers: L, marque: MARQUE }); await this.saveData(this.etat);
  }
  async deverrouille(r, dit) {
    const a = this.app.vault.adapter, f = this.manifest.dir + '/vault.ton'; if (!await a.exists(f)) throw new Error(T('The file vault.ton is missing. Download the vault again.', 'Le fichier vault.ton manque. Télécharge encore le coffre.'));
    const p = marquee(await ouvre(await a.readBinary(f), r.contenu), r.id), noms = new Set(p.F.map(x => x[0]));
    this.vierge(noms); for (let i = 1; i < 9; i++) { const e = this.manifest.dir + `/essai-${i}.ton`; if (await a.exists(e)) await a.remove(e); } // restes d'un ancien essai
    await this.pose(p, dit); Object.assign(this.etat, { cle: r.cle, licence: r.id, le: new Date().toISOString() }); for (const k of ['retire', 'essai', 'essaiFini', 'essaiCle']) delete this.etat[k]; await this.saveData(this.etat);
    new Notice(T('Vault unlocked. Reloading…', 'Coffre ouvert. Rechargement…')); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1200);
  }
};

module.exports = (() => { const module = {};
// À la place du plugin de clé, dans le coffre de test. Obsidian montre l'interface, les titres et les nombres ; le texte des notes n'arrive jamais ici. Claude le demande au service avec vault.py.
const { Modal, Plugin, MarkdownView, MarkdownRenderer, MarkdownRenderChild, ItemView, WorkspaceLeaf, Notice, requestUrl } = require('obsidian'), C = require('crypto'), Z = require('zlib'), MARQUE = '%%online%%', SECTION = 'ton-section';
const ECRITURES = ['create', 'createBinary', 'createFolder', 'modify', 'modifyBinary', 'append', 'process', 'rename', 'delete', 'trash', 'copy'];
const fr = () => document.body.hasClass('ton-fr') || !document.body.hasClass('ton-en') && localStorage.getItem('language') === 'fr', T = (a, b) => fr() ? b : a, nb = n => n.toLocaleString(fr() ? 'fr' : 'en'), notes = n => nb(n) + ' note' + (n > 1 ? 's' : ''), sansNo = t => t.replace(/^\d+ - /, '');
class Section extends ItemView {
  constructor(l, p) { super(l); this.p = p; this.icon = 'folder'; this.navigation = true; this.d = ''; } getViewType() { return SECTION; } getDisplayText() { return sansNo(this.d.split('/').pop()) || 'Vault'; } getState() { return { d: this.d }; }
  async setState(s, r) { this.d = s?.d || ''; if (r) r.history = true; await this.peint(); this.titleEl?.setText(this.getDisplayText()); this.leaf.updateHeader?.(); return super.setState(s, r); }
  async peint() { const c = this.contentEl; c.empty(); this.r?.unload(); this.r = new MarkdownRenderChild(c.createDiv('markdown-rendered ton-section')); this.r.load(); await MarkdownRenderer.render(this.app, this.p.section(this.d), this.r.containerEl, '', this.r); }
  async onClose() { this.r?.unload(); }
}
const VRAI = typeof Cle !== 'undefined'; // collé après le vrai plugin de clé par empaquete.js ; seul, il sert au coffre de test
module.exports = class extends (VRAI ? Cle : Plugin) {
  async onload() {
    if (VRAI) { await super.onload(); if (!this.ouvert) return; this.d = { service: ADRESSE, index: this.etat.index }; } // même clé, même activation, même fichier de réglages qu'avant
    else { this.d = await this.loadData(); this.etat = { niveau: this.d.niveau, ...(this.d.lire ? { lecture: { n: this.d.lire, h: 24 } } : {}) }; } this.pages = new Map(); this.suisCompte(); const moi = this, P = MarkdownView.prototype, met = P.setViewData, garde = P.save; this.registerView(SECTION, l => new Section(l, this));
    P.setViewData = function (t, vide) { met.call(this, this.file && t.includes(MARQUE) ? moi.fermee(this.file, t) : t, vide); };
    const lecture = () => this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof MarkdownView && l.view.getMode() !== 'preview') { const e = l.getViewState(); e.state = { ...e.state, mode: 'preview' }; l.setViewState(e); } }); for (const e of ['layout-change', 'active-leaf-change', 'file-open']) this.registerEvent(this.app.workspace.on(e, lecture)); document.body.addClass('ton-lecture'); this.register(() => document.body.removeClass('ton-lecture'));
    this.registerEvent(this.app.workspace.on('ton-618:langue', () => { this.app.workspace.getLeavesOfType(SECTION).forEach(l => { l.view.peint(); l.view.titleEl?.setText(l.view.getDisplayText()); }); }));
    P.save = async function () {}; this.register(() => { P.setViewData = met; P.save = garde; });
    // aucune note ne s'ouvre : on arrive sur les nombres de son dossier
    try { this.listes = new Set(JSON.parse(await this.app.vault.adapter.read(this.manifest.dir + '/listes.json'))); } catch { this.listes = new Set(); }
    const L = WorkspaceLeaf.prototype, pose = L.setViewState, ouvre = L.openFile; this.register(() => { L.setViewState = pose; L.openFile = ouvre; });
    L.setViewState = function (v, e) { const p = v?.state?.file; if (v?.type === 'markdown' && moi.bloquee(p)) { moi.previens(p); v = { type: SECTION, active: v.active, state: { d: moi.dossier(p) } }; } return pose.call(this, v, e); };
    L.openFile = function (f, o) { return moi.bloquee(f?.path) ? this.setViewState({ type: 'markdown', active: o?.active !== false, state: { file: f.path } }) : ouvre.call(this, f, o); };
    this.app.workspace.onLayoutReady(() => this.app.workspace.iterateAllLeaves(l => { if (this.bloquee(l.view?.file?.path)) l.setViewState({ type: 'markdown', state: { file: l.view.file.path } }); }));
    const V = this.app.vault; if (!VRAI) for (const n of ECRITURES) { const avant = V[n]; V[n] = async () => { if (Date.now() - (this.vu || 0) > 4000) { this.vu = Date.now(); new Notice(T('This vault is read-only.', 'Ce coffre est en lecture seule.')); } throw new Error('This vault is read-only.'); }; this.register(() => { V[n] = avant; }); }
    this.registerDomEvent(document, 'click', e => { // un dossier montre ses nombres au lieu de se déplier ; un lien de dossier aussi
      const t = e.target instanceof Element && e.target.closest('.nav-folder-title'), a = e.target instanceof Element && e.target.closest('a[href^="#ton:"]'), d = t?.dataset.path ?? (a && decodeURIComponent(a.getAttribute('href').slice(5))); if (!d || d === '/') return;
      e.preventDefault(); e.stopPropagation(); this.app.workspace.getLeaf(false).setViewState({ type: SECTION, active: true, state: { d } });
    }, { capture: true });
  }
  // ----- avec le vrai plugin de clé
  async niveau(d) { // reçu avec le contrôle de la clé, chaque heure. Chaque version a sa propre recherche : après un achat, tout ce qui montre des nombres est refait
    const avant = this.etat.niveau, neuf = d.index && (d.index.k !== this.etat.index?.k || d.index.n !== this.etat.index?.n); if (neuf) { this.etat.index = this.d.index = d.index; this.pages.clear(); this.T = null; }
    const offre = Number(d.remise || 0) !== Number(this.etat.remise || 0); this.etat.remise = Number(d.remise || 0); await super.niveau(d); if (offre && !neuf) await this.saveData(this.etat); if (offre) this.app.plugins.plugins['ton-618']?.jauges?.(); if (neuf) await this.saveData(this.etat); if (avant !== d.niveau || neuf) this.refais();
  }
  // ----- le vrai compte des notes lues par Claude : c'est le service qui le tient, quelle que soit l'application où Claude travaille
  suisCompte() { const va = () => { if (!document.hidden) this.releve(); }; this.app.workspace.onLayoutReady(va); this.registerInterval(window.setInterval(va, 45e3)); this.registerDomEvent(window, 'focus', va); this.registerDomEvent(document, 'visibilitychange', va); }
  async releve(vite) { if (!VRAI || !this.ouvert || !this.cle?.cle || this.enReleve || !vite && Date.now() - (this.releveLe || 0) < 8e3) return; this.enReleve = true; this.releveLe = Date.now(); try { const r = await demande('/compte', { jeton: this.cle.cle }); if (r.bon) this.app.plugins.plugins['ton-618']?.recoitCompte?.(r); } catch (e) { console.warn('TON 618 Key', e.message); } finally { this.enReleve = false; } }
  // ----- les resets gratuits, comptés par personne : c'est le service qui retient qui l'a pris
  demandeRemise() { const m = new Modal(this.app), moi = this; m.titleEl.setText(T('Reset your reading limit?', 'Remettre ta limite à zéro ?')); m.contentEl.createEl('p', { text: this.etat.remise > 1 ? T(`Your count goes back to zero now. You have ${this.etat.remise} free resets: keep them for the days when you need them.`, `Ton compte revient à zéro maintenant. Tu as ${this.etat.remise} resets gratuits : garde-les pour les jours où tu en as besoin.`) : T('Your count goes back to zero now. This is your last free reset, so keep it for a day when you need it.', 'Ton compte revient à zéro maintenant. C’est ton dernier reset gratuit : garde-le pour un jour où tu en as besoin.') }); const b = m.contentEl.createDiv('modal-button-container'), o = b.createEl('button', { cls: 'mod-cta', text: T('Reset now', 'Remettre à zéro') }); b.createEl('button', { text: T('Later', 'Plus tard') }).onclick = () => m.close(); o.onclick = async () => { o.disabled = true; await moi.remets(); m.close(); }; m.open(); }
  async remets() { let r; try { r = await demande('/remise', { jeton: this.cle.cle }); } catch { return void new Notice(T('No answer from the service. Your free reset is still there: try again in a minute.', 'Pas de réponse du service. Ton reset gratuit est toujours là : réessaie dans une minute.'), 8000); }
    const co = this.app.plugins.plugins['ton-618']; if (r.bon || r.erreur === 'deja') { this.etat.remise = r.reste || 0; await this.saveData(this.etat); }
    if (r.bon && co?.reglages?.lecture) { const C = co.reglages.lecture; C.vus = {}; C.claude = {}; C.dit = 0; C.pris = Date.now(); if (C.vrai) C.vrai = { lues: 0, periode: 0, fin: 0 }; co.oublieClaude?.(); await co.saveData(co.reglages); } co?.jauges?.();
    new Notice(r.bon ? T('Your count is back to zero. Claude can read again.', 'Ton compte est revenu à zéro. Claude peut relire.') : r.erreur === 'vide' ? T('Claude has not opened a note yet today, so there is nothing to reset. Your free reset is still there.', 'Claude n’a encore ouvert aucune note aujourd’hui : rien à remettre à zéro. Ton reset gratuit est toujours là.') : r.erreur === 'deja' ? T('You already used your free resets.', 'Tu as déjà utilisé tes resets gratuits.') : T('The service refused the reset.', 'Le service a refusé le reset.'), 8000); }
  refais() { const co = this.app.plugins.plugins['ton-618']; if (co) { co.gb = null; co.traduit?.(); } else this.app.workspace.trigger('ton-618:langue'); }
  async biblio() {} // plus rien à télécharger
  async remarque() { await this.menage(); return super.remarque(); }
  async menage() { // après la mise à jour : la bibliothèque posée par les anciennes versions s'en va, et seulement elle
    const B = this.etat.biblio; if (!B || this.occupe) return; this.occupe = true; try {
      const fs = require('fs'), path = require('path'), r = this.app.vault.adapter.getBasePath(), L = Object.keys(B.fichiers || {}).filter(c => c.startsWith('08 - Library/') && !c.split('/').includes('..') && !this.etat.fichiers[c]);
      for (let i = 0; i < L.length; i += 60) await Promise.all(L.slice(i, i + 60).map(c => fs.promises.rm(path.join(r, c), { force: true }))); await fs.promises.rm(path.join(r, '08 - Library/.notes'), { recursive: true, force: true });
      for (const f of fs.readdirSync(path.join(r, this.manifest.dir))) if (/^library-\d+\.ton$/.test(f)) fs.rmSync(path.join(r, this.manifest.dir, f)); delete this.etat.biblio; delete this.etat.biblioEnCours; await this.saveData(this.etat); this.vides(r);
    } catch (e) { console.error('TON 618 Key', e); } finally { this.occupe = false; }
  }
  async secretIndex() { if ((!this.d.index || this.d.index.n !== this.etat.niveau) && VRAI) { const d = await demande('/check', { jeton: this.cle.cle }); if (d.bon) await this.niveau(d); } if (!this.d.index) throw new Error('No index key.'); return this.d.index; }
  bloquee(p) { return !!p && p.endsWith('.md') && p.includes('/') && !/^Licenses\/|credit|licen[sc]e/i.test(p); } // les crédits et les licences restent lisibles
  dossier(p) { const d = p.split('/').slice(0, -1), n = p.split('/').pop().slice(0, -3); if (d.length > 2 && d[d.length - 1] === n && !this.listes.has(p)) d.pop(); return d.join('/'); }
  previens(p) { if (!this.listes.has(p)) this.refuse(); }
  refuse() { if (Date.now() - (this.dernier || 0) < 1500) return; this.dernier = Date.now(); new Notice(T('Only your Claude can open the notes. Ask it for what you want to make.', 'Seul ton Claude peut ouvrir les notes. Demande-lui ce que tu veux créer.')); }
  compte(d) { return this.app.vault.getMarkdownFiles().filter(f => f.path.startsWith(d + '/')).length; }
  sujets(d) { const Q = this.app.plugins.plugins['ton-618']?.grande?.()?.bras; return !Q ? [] : d === '08 - Library' ? Q.sujets : Q.sujets.filter(s => s.dossier === d); }
  section(d) { // les nombres d'un dossier, jamais la liste de ses notes
    const o = this.app.vault.getAbstractFileByPath(d), L = (o?.children || []).filter(x => x.children && this.compte(x.path)).map(x => [`[${sansNo(x.name)}](#ton:${encodeURIComponent(x.path)})`, this.compte(x.path)]).sort((a, b) => b[1] - a[1]), G = new Map(); let biblio = 0; for (const s of this.sujets(d)) { const n = s.nom.split('/'); biblio += s.n; if (!G.has(n[0])) G.set(n[0], []); G.get(n[0]).push([n[1], s.n]); }
    const ici = d === '08 - Library' ? 0 : this.compte(d), haut = d.includes('/') ? `[← ${sansNo(d.split('/').slice(-2)[0])}](#ton:${encodeURIComponent(d.split('/').slice(0, -1).join('/'))})\n\n` : '', table = (t, L) => `\n| ${t} | ${T('Notes', 'Notes')} |\n|:--|--:|\n` + L.map(([a, n]) => `| ${a} | ${nb(n)} |`).join('\n') + '\n';
    return `${haut}# ${sansNo(d.split('/').pop())}\n\n**${notes(ici + biblio)}**\n\n${this.dit()}\n` + (L.length && d !== '08 - Library' ? table(T('In this folder', 'Dans ce dossier'), L) : '') + (G.size ? `\n## ${T('Library notes', 'Notes de la bibliothèque')}\n` + [...G].map(([g, L]) => table(g, L)).join('\n') : '');
  }
  dit() { return '> [!info] ' + T('Your Claude reads these notes for you', 'Ton Claude lit ces notes pour toi') + '\n> ' + T('Ask Claude for what you want to make. It finds the right notes by itself.', 'Demande à Claude ce que tu veux créer. Il trouve tout seul les bonnes notes.') + '\n'; }
  fermee(f, t) { const e = t.match(/^---\n[\s\S]*?\n---\n/)?.[0] || '', r = t.match(/^> (.+)$/m)?.[1] || '', d = f.parent.path, seul = f.parent.name === f.basename && d.includes('/') ? d.split('/').slice(0, -1).join('/') : d; if (t.includes('%%index%%')) return e + this.section(d === '/' ? '' : d); return `${e}# ${f.basename}\n\n${r}\n\n${this.dit()}\n${T('Folder: ', 'Dossier : ')}[${sansNo(seul.split('/').pop())}](#ton:${encodeURIComponent(seul)}) · ${notes(this.compte(seul))}\n`; }
  page(n) { // un morceau de l'index : des mots et des titres, jamais le texte
    let p = this.pages.get(n); if (p) return p; p = (async () => { const x = await this.secretIndex(), k = Buffer.from(x.k, 'hex'); n = x.n + '/' + n; const b = Buffer.from((await requestUrl({ url: this.d.service + '/' + n })).arrayBuffer); for (let i = 0, j = 0; i < b.length; i += 64, j++) { const h = C.createHash('sha512').update(k).update(n + ':' + j).digest(); for (let q = 0; q < 64 && i + q < b.length; q++) b[i + q] ^= h[q]; } return b; })();
    const q = n; this.pages.set(q, p); p.catch(() => this.pages.delete(q)); if (this.pages.size > 120) this.pages.delete(this.pages.keys().next().value); return p;
  }
  fiche() { return `meta-${this.etat.niveau || 'free'}.json`; } // les sujets et les nombres de cette version
  async titres(k) { this.T = this.T || new Map(); if (!this.T.has(k)) { this.T.set(k, JSON.parse(Z.inflateRawSync(await this.page(`t/${k}.bin`)))); if (this.T.size > 40) this.T.delete(this.T.keys().next().value); } return this.T.get(k); }
};

return module.exports; })();
