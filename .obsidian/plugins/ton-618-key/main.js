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
  membre: () => T('You are not in our Discord server yet. Join it, then press Unlock again.', 'Tu n’es pas encore dans notre serveur Discord. Rejoins-le, puis appuie encore sur Ouvrir.'),
  fini: () => T('This free trial is over. To come back, get the full vault on Discord.', 'Cet essai gratuit est terminé. Pour revenir, prends le coffre complet sur Discord.'),
  deja: () => T('A free trial was already used in this Obsidian.', 'Un essai gratuit a déjà servi dans cet Obsidian.'),
  ferme: () => T('The free trial is closed for now.', 'L’essai gratuit est fermé pour le moment.'),
  service: () => T('Discord does not answer. Try again in a minute.', 'Discord ne répond pas. Réessaie dans une minute.'),
  replaced: () => T('This key was replaced by a reset. Use your new key from Discord.', 'Cette clé a été remplacée. Utilise ta nouvelle clé, sur Discord.')
};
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
  constructor(p, bloque, fin) { super(p.app); this.p = p; this.bloque = bloque; this.fin = fin; } // fin : pourquoi l'essai gratuit s'est arrêté
  onOpen() {
    const c = this.contentEl; this.modalEl.addClass('ton-cle'); this.titleEl.setText(this.fin === 'temps' ? T('Your free trial is over', 'Ton essai gratuit est terminé') : this.fin === 'membre' ? T('Your free trial is paused', 'Ton essai gratuit est en pause') : this.fin === 'reseau' ? T('Connect to continue', 'Connecte-toi pour continuer') : T('Unlock your vault', 'Ouvre ton coffre'));
    if (this.fin) c.createEl('p', { cls: 'ton-cle-fin', text: { temps: T('Thank you for the visit! To keep everything, with all the skills, the library and every update, open #how-to-buy on our Discord server. Then paste your key here.', 'Merci de ta visite ! Pour tout garder, avec tous les skills, la bibliothèque et chaque mise à jour, ouvre #how-to-buy sur notre serveur Discord. Ensuite, colle ta clé ici.'), membre: T('The free trial is for members of our Discord server. Join it again, then paste the same trial key.', 'L’essai gratuit est réservé aux membres de notre serveur Discord. Reviens dessus, puis colle la même clé d’essai.'), reseau: T('The free trial needs an internet connection. Check it, then reopen the vault.', 'L’essai gratuit a besoin d’internet. Vérifie ta connexion, puis rouvre le coffre.') }[this.fin] });
    if (this.bloque) c.createEl('p', { cls: 'ton-cle-etat erreur', text: T('This vault needs a new key. The last one was reset, or it is active in another Obsidian.', 'Ce coffre a besoin d’une nouvelle clé. La dernière a été remplacée, ou elle sert dans un autre Obsidian.') });
    if (!this.fin) c.createEl('p', { text: T('Paste the key you received on Discord. To see it again, open How to buy and press My license.', 'Colle la clé reçue sur Discord. Pour la revoir, ouvre How to buy et appuie sur My license.') });
    const z = c.createEl('textarea', { attr: { placeholder: 'TON618-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', 'aria-label': T('Your key', 'Ta clé'), spellcheck: 'false', rows: '2' } });
    const e = c.createEl('p', { cls: 'ton-cle-etat', attr: { role: 'status' } }), b = c.createEl('button', { cls: 'mod-cta', text: T('Unlock', 'Ouvrir') });
    const va = async () => {
      if (b.disabled || !z.value.trim()) return; b.disabled = true; e.removeClass('erreur'); e.setText(T('Checking your key…', 'Je vérifie ta clé…'));
      try { const r = await this.p.active(z.value); if (r.visite) { await this.p.commence(r.visite.essai, r.visite.parties, z.value.trim(), x => e.setText(x)); return this.close(); } await this.p.deverrouille(r, (i, n) => e.setText(T(`Opening the vault… ${i} of ${n} files`, `J'ouvre le coffre… ${i} fichiers sur ${n}`))); this.close(); }
      catch (x) { console.error('TON 618 Key', x); e.addClass('erreur'); e.setText(x.name === 'OperationError' ? T('This key was made for another version of the vault.', 'Cette clé a été faite pour une autre version du coffre.') : x.message); b.disabled = false; }
    };
    if (this.fin && this.p.etat.essaiCle) { const place = createDiv('ton-cle-boutons'); z.before(place); this.rouvre(place, k => { z.value = k; va(); }); }
    if (SERVEUR.startsWith('https://')) { // pas encore de clé : le serveur Discord s'ouvre dans le navigateur
      const d = c.createDiv('ton-cle-discord'), t = d.createDiv(); t.createEl('strong', { text: this.bloque ? T('Need your new key?', 'Besoin de ta nouvelle clé ?') : this.fin ? T('Our Discord server', 'Notre serveur Discord') : T('Try the vault for free', 'Essaie le coffre gratuitement') });
      if (this.bloque || this.fin) t.createDiv({ text: T('Everything happens there.', 'Tout se passe là-bas.') });
      else { const o = t.createEl('ol'); for (const x of enFr() ? ['Rejoins notre serveur Discord.', 'Ouvre le salon #free-trial.', 'Appuie sur le bouton Free trial.', 'Colle ta clé d’essai ici.'] : ['Join our Discord server.', 'Open the #free-trial channel.', 'Press the Free trial button.', 'Paste your trial key here.']) o.createEl('li', { text: x }); }
      const l = d.createEl('a', { cls: 'ton-cle-rejoindre', href: SERVEUR, attr: { target: '_blank', rel: 'noopener', title: SERVEUR } }); setIcon(l.createSpan(), 'message-circle'); l.createSpan({ text: T('Join the server', 'Rejoindre le serveur') });
    }
    b.onclick = va; z.onkeydown = x => { if (x.key === 'Enter') { x.preventDefault(); va(); } }; setTimeout(() => z.focus(), 50);
  }
  async rouvre(place, va) { // un essai rallongé, ou une personne revenue sur le serveur : un seul bouton, sans recoller la clé
    let d; try { d = await demande('/check', { essai: this.p.etat.essaiCle, installation: this.p.pc.code }); } catch { return; } if (!d.rouvre && !d.essai || !place.isConnected) return;
    const b = place.createEl('button', { cls: 'mod-cta', text: T('Continue my free trial', 'Continuer mon essai gratuit') }); b.onclick = () => { b.disabled = true; va(this.p.etat.essaiCle); setTimeout(() => { b.disabled = false; }, 4000); };
  }
  onClose() { this.contentEl.empty(); }
}
class Visite extends Modal { // pendant l'essai : acheter, ou entrer sa clé
  constructor(p) { super(p.app); this.p = p; }
  onOpen() {
    const c = this.contentEl; this.modalEl.addClass('ton-cle'); this.titleEl.setText(T('You are on a free trial', 'Tu es en essai gratuit'));
    c.createEl('p', { text: T('Enjoy the visit! It lasts for a limited time. The full vault opens every skill, the library of more than 250,000 notes and all the updates.', 'Profite de la visite ! Elle dure un temps limité. Le coffre complet ouvre tous les skills, la bibliothèque de plus de 250 000 notes et toutes les mises à jour.') });
    c.createEl('p', { cls: 'ton-cle-etat', text: T('To get it: open #how-to-buy on our Discord server and press Buy the vault.', 'Pour l’avoir : ouvre #how-to-buy sur notre serveur Discord et appuie sur Buy the vault.') });
    const z = c.createDiv('ton-cle-boutons'); if (SERVEUR.startsWith('https://')) z.createEl('a', { cls: 'ton-cle-rejoindre', href: SERVEUR, text: T('Open Discord', 'Ouvrir Discord'), attr: { target: '_blank', rel: 'noopener' } }); const b = z.createEl('button', { text: T('I have my key', 'J’ai ma clé') }); b.onclick = () => { this.close(); new Ecran(this.p, false).open(); };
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
module.exports = class extends Plugin {
  async onload() {
    this.etat = await this.loadData() || {}; this.pc = await installation(); const r = this.etat.cle ? await lit(this.etat.cle, this.pc) : null;
    this.ouvert = !!r && !r.erreur && !this.etat.retire; if (this.ouvert) this.cle = r;
    this.addCommand({ id: 'unlock', name: T('Enter my key', 'Entrer ma clé'), checkCallback: v => { if (this.ouvert && !this.essai) return false; if (!v) this.essai ? new Ecran(this, false).open() : this.ecran(); return true; } });
    this.addCommand({ id: 'update', name: T('Update the vault', 'Mettre à jour le coffre'), checkCallback: v => { if (!this.ouvert || this.essai) return false; if (!v) this.demandeMaj(); return true; } });
    if (this.ouvert) {
      this.verrou(); this.app.workspace.onLayoutReady(async () => { this.lecture(); this.bouton(); this.direct(this.etat.cle.replace(/\s+/g, '')); await this.remarque(); await this.caches(); await this.range(); await this.controle(); });
      this.registerInterval(window.setInterval(() => this.controle(), HEURE)); this.registerInterval(window.setInterval(() => this.regarde(), 10 * 60e3)); // la clé : une requête par heure. La version : un fichier public, qui ne compte pas
      this.registerInterval(window.setInterval(() => this.caches(), 2 * 60e3)); this.registerDomEvent(window, 'focus', () => this.caches()); document.body.addClass('ton-lecture'); this.register(() => document.body.removeClass('ton-lecture')); this.registerEvent(this.app.workspace.on('layout-change', () => this.bouton())); this.registerEvent(this.app.workspace.on('ton-618:langue', () => this.bouton())); this.register(() => document.querySelector('.ton-maj')?.remove()); return;
    }
    this.addRibbonIcon('key-round', T('Enter my key', 'Entrer ma clé'), () => this.essai ? new Visite(this).open() : this.ouvert ? new Notice(T('This vault is already unlocked.', 'Ce coffre est déjà ouvert.')) : this.ecran());
    this.app.workspace.onLayoutReady(() => this.etat.essai ? this.visite() : this.ferme()); // coffre neuf, copié ailleurs ou clé remplacée
  }
  direct(passe) { // une connexion ouverte pendant que le coffre l'est : elle sert seulement à compter les coffres ouverts. Sans elle, tout marche pareil
    let w, att, rate = 0, vu = 0, fini = false; const va = () => {
      clearTimeout(att); if (fini || w && w.readyState < 2) return; try { w = new WebSocket(ADRESSE.replace(/^http/, 'ws') + '/direct', ['ton618-vault', passe]); } catch { return; } const moi = w; vu = Date.now();
      moi.onopen = () => { rate = 0; vu = Date.now(); }; moi.onmessage = () => { vu = Date.now(); }; moi.onclose = () => { if (!fini && moi === w) att = setTimeout(va, Math.min(5e3 * 2 ** rate++, HEURE) * (1 + Math.random())); };
    };
    const n = window.setInterval(() => { if (w?.readyState !== 1) return; if (Date.now() - vu > 5 * 60e3) { const v = w; w = null; v.close(); va(); } else w.send('p'); }, 2 * 60e3), retour = () => { rate = 0; va(); };
    window.addEventListener('online', retour); this.coupe = () => { fini = true; clearTimeout(att); clearInterval(n); window.removeEventListener('online', retour); w?.close(); }; this.register(this.coupe); va();
  }
  ecran() { new Ecran(this, !!this.etat.cle, this.etat.essaiFini).open(); }

  // ----- Essai gratuit : l'heure et la présence sur le serveur Discord sont vérifiées en ligne, jamais avec l'horloge de l'ordinateur
  async visite() {
    let d; for (let i = 0; i < 3 && !d; i++) try { d = await demande('/check', { essai: this.etat.essai.cle, installation: this.pc.code }); } catch { await sleep(1500); }
    if (!d) { await this.app.plugins.disablePlugin('ton-618'); return new Ecran(this, false, 'reseau').open(); } if (!d.essai) return this.finVisite(d.fini || 'temps');
    this.ouvert = true; this.cle = { contenu: b64(d.essai.cle), id: d.essai.id }; this.compte(d.essai.reste); this.neuf = d.neuf || null; if (!this.app.plugins.plugins['ton-618']) try { await this.app.plugins.enablePlugin('ton-618'); } catch {}
    this.verrou(); this.lecture(); this.bouton(); document.body.addClass('ton-lecture'); this.register(() => document.body.removeClass('ton-lecture')); this.register(() => document.querySelector('.ton-maj')?.remove());
    for (const e of ['layout-change', 'ton-618:langue']) this.registerEvent(this.app.workspace.on(e, () => this.bouton())); this.registerInterval(window.setInterval(() => this.caches(), 2 * 60e3));
    this.registerInterval(window.setInterval(() => { const r = this.essai.fin - performance.now(); if (r <= 0) this.finVisite('temps'); else if (r < 5 * 60e3 && !this.essai.dit) { this.essai.dit = true; new Notice(T('Your free trial ends soon. To keep the vault, open #how-to-buy on our Discord server.', 'Ton essai gratuit se termine bientôt. Pour garder le coffre, ouvre #how-to-buy sur notre serveur Discord.'), 15000); } }, 1000));
    this.registerInterval(window.setInterval(async () => { try { const d = await demande('/check', { essai: this.etat.essai.cle, installation: this.pc.code }); if (!d.essai) return this.finVisite(d.fini || 'temps'); this.compte(d.essai.reste); this.neuf = d.neuf || null; this.bouton(); } catch {} }, 10 * 60e3)); // en veille ou hors ligne : le compte local continue
    this.direct(`${this.etat.essai.cle.trim()}.${this.pc.code}`); await this.caches(); await this.range();
  }
  compte(s) { this.essai = { ...this.essai, fin: performance.now() + s * 1000 }; }
  async finVisite(raison) { // retire seulement les fichiers que l'essai avait posés
    if (this.finie) return; this.finie = true; this.coupe?.(); this.ouvert = false; for (let i = 0; this.occupe && i < 100; i++) await sleep(200); this.occupe = true; new Notice(T('Your free trial is over. Thank you for the visit!', 'Ton essai gratuit est terminé. Merci de ta visite !'), 8000);
    const fs = require('fs'), path = require('path'), racine = this.app.vault.adapter.getBasePath(), C = this.app.vault.configDir; try { await this.app.plugins.disablePluginAndSave('ton-618'); } catch {}
    this.app.workspace.iterateAllLeaves(l => { if (l.getRoot() === this.app.workspace.rootSplit) setTimeout(() => l.detach(), 0); }); await sleep(300);
    for (const c of Object.keys(this.etat.fichiers || {})) if (![`${C}/community-plugins.json`, ...LIBRES].includes(c) && !c.startsWith(this.manifest.dir + '/')) try { fs.rmSync(path.join(racine, c), { force: true }); } catch (e) { console.warn('TON 618 Key', e.message); }
    for (let i = 1; i < 9; i++) fs.rmSync(path.join(racine, this.manifest.dir, `essai-${i}.ton`), { force: true }); this.vides(racine); for (const d of ['.claude', C + '/snippets']) try { fs.rmdirSync(path.join(racine, d)); } catch {}
    fs.writeFileSync(path.join(racine, C, 'community-plugins.json'), '["ton-618-key"]'); this.etat.essaiCle = this.etat.essai?.cle; for (const k of ['essai', 'fichiers', 'version', 'marque']) delete this.etat[k]; this.etat.essaiFini = raison; await this.saveData(this.etat); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1200);
  }
  async paquetEssai(lire) { const F = []; for (let i = 1; ; i++) { const o = await lire(i); if (!o) break; F.push(...(await ouvre(o, this.cle.contenu, true)).F); } return marquee({ version: 0, F }, this.cle.id); }
  async majEssai() { // le bouton « Mettre à jour » pendant l'essai : même clé, même heure de fin. Tout est téléchargé avant de demander la nouvelle clé du paquet
    const P = this.neuf, cle = this.etat.essai?.cle; if (!P || !cle || this.pose_) return; const dit = x => { this.pose_ = x; this.bouton(); }; dit(T('Downloading…', 'Téléchargement…'));
    try {
      const O = await this.telecharge(P, dit), r = await this.active(cle); if (!r.visite) throw new Error('No trial.'); const memes = r.visite.parties.length === P.length && r.visite.parties.every((p, i) => p.empreinte === P[i].empreinte);
      while (this.occupe) await sleep(200); this.occupe = true; await this.commence(r.visite.essai, r.visite.parties, cle, dit, memes ? O : null, true); this.neuf = null; // reste occupé jusqu'au rechargement
    } catch (e) { console.warn('TON 618 Key', e.message); this.occupe = false; this.pose_ = null; this.bouton(); new Notice(T('The update did not work. Your vault has not lost anything. Try again later.', "La mise à jour n'a pas marché. Ton coffre n'a rien perdu. Réessaie plus tard."), 8000); }
  }
  async telecharge(parties, dit) {
    const O = []; for (const [i, p] of parties.entries()) { dit(T(`Downloading… ${i + 1} of ${parties.length}`, `Téléchargement… ${i + 1} sur ${parties.length}`)); const o = (await requestUrl({ url: `${ADRESSE}/${p.fichier}` })).arrayBuffer; if (hex(await sha(o)) !== p.empreinte) throw new Error(T('The download is damaged. Try again.', 'Le téléchargement est abîmé. Réessaie.')); O.push(o); }
    return O;
  }
  async commence(e, parties, cle, dit, pret, maj) { // télécharge, contrôle, puis pose les fichiers de l'essai
    const O = pret || await this.telecharge(parties, dit);
    this.cle = { contenu: b64(e.cle), id: e.id }; const p = await this.paquetEssai(i => O[i - 1]), noms = new Set(p.F.map(x => x[0])); this.vierge(noms); const a = this.app.vault.adapter;
    this.etat.fichiers = { ...Object.fromEntries(p.F.map(([c]) => [c, ''])), ...this.etat.fichiers }; this.etat.essai = { cle }; delete this.etat.essaiFini; delete this.etat.essaiCle; await this.saveData(this.etat); // noté avant d'écrire : même coupé en route, tout pourra être retiré
    for (const [i, o] of O.entries()) await a.writeBinary(this.manifest.dir + `/essai-${i + 1}.ton`, o); await this.pose(p, (i, n) => dit(T(`Opening the vault… ${i} of ${n} files`, `J'ouvre le coffre… ${i} fichiers sur ${n}`)));
    new Notice(maj ? T('Vault updated. Reloading…', 'Coffre à jour. Rechargement…') : T('Enjoy your free trial! Reloading…', 'Bon essai gratuit ! Rechargement…')); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1200);
  }
  vierge(noms) { if (!this.etat.cle && !this.etat.essai && this.app.vault.getFiles().some(x => !noms.has(x.path) && !LIBRES.includes(x.path))) throw new Error(T('This folder already has other notes. Open the vault folder you downloaded, without adding anything to it.', "Ce dossier contient déjà d'autres notes. Ouvre le dossier du coffre téléchargé, sans rien y ajouter.")); }
  async active(cle) { // utilise la clé : possible une seule fois
    if (!ADRESSE) throw new Error(T('Activation is not open yet.', "L'activation n'est pas encore ouverte.")); let d; try { d = await demande('/activate', { cle, installation: this.pc.code }); } catch { throw new Error(T('Could not reach the activation service. Check your connection and try again.', 'Le service ne répond pas. Vérifie ta connexion et réessaie.')); }
    if (d.essai) return { visite: d }; if (!d.jeton) throw new Error((ERREURS[d.erreur] || ERREURS.invalid)()); const r = await lit(d.jeton, this.pc); if (r.erreur) throw new Error(r.erreur); return r;
  }
  async ferme() { if (this.etat.cle) await this.app.plugins.disablePlugin('ton-618'); this.ecran(); }

  // ----- Lecture seule
  verrou() {
    const V = this.app.vault, dit = () => { if (Date.now() - (this.vu || 0) > 4000) { this.vu = Date.now(); new Notice(T('Adding or changing anything in this vault is not allowed. New content only comes with the official updates.', 'Il est interdit d’ajouter ou de changer quoi que ce soit dans ce coffre. Le nouveau contenu arrive seulement avec les mises à jour officielles.')); } };
    for (const n of ECRITURES) { const avant = V[n]; if (typeof avant !== 'function') continue; V[n] = async () => { dit(); throw new Error(T('This vault is read-only.', 'Ce coffre est en lecture seule.')); }; this.register(() => { V[n] = avant; }); }
    const plus = () => { clearTimeout(this.att); this.att = setTimeout(() => this.range(), 1500); };
    this.app.workspace.onLayoutReady(() => { for (const e of ['create', 'modify', 'delete', 'rename']) this.registerEvent(V.on(e, plus)); });
    for (const e of ['layout-change', 'active-leaf-change', 'file-open']) this.registerEvent(this.app.workspace.on(e, () => this.lecture()));
  }
  lecture() { this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof MarkdownView && l.view.getMode() !== 'preview') { const e = l.getViewState(); e.state = { ...e.state, mode: 'preview' }; l.setViewState(e); } }); }
  async paquet() { if (this.essai) return this.paquetEssai(async i => { const f = this.manifest.dir + `/essai-${i}.ton`; return await this.app.vault.adapter.exists(f) ? this.app.vault.adapter.readBinary(f) : null; }); return marquee(await ouvre(await this.app.vault.adapter.readBinary(this.manifest.dir + '/vault.ton'), this.cle.contenu), this.cle.id); }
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
        for (const f of va(d)) if (L[`${d}/${f.name}`] === undefined && f.name !== 'data.json' && !(e.name === 'ton-618-key' && /^(vault|library-\d+|essai-\d+)\.ton$/.test(f.name)) && !Object.keys(L).some(x => x.startsWith(`${d}/${f.name}/`))) X.push(`${d}/${f.name}`);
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
    if (!b) { b = createEl('button', { cls: 'ton-maj' }); b.onclick = () => this.essai ? this.neuf ? this.majEssai() : new Visite(this).open() : this.demandeMaj(); } const l = z.querySelector('.ton-langue') || z.querySelector('.workspace-tab-header-tab-list'); if (b.parentElement !== z || b.nextElementSibling !== l) z.insertBefore(b, l);
    const e = this.pose_ ? 'pose' : this.neuf ? 'neuf' : this.essai ? 'essai' : 'ajour', n = { pose: this.pose_ || '', neuf: T('Update', 'Mettre à jour'), ajour: T('Up to date', 'À jour'), essai: T('Free trial', 'Essai gratuit') }[e], cle = e + n; if (b.dataset.cle === cle) return; b.dataset.cle = cle; b.dataset.etat = e; b.disabled = e === 'pose'; b.empty();
    setIcon(b.createSpan(), { pose: 'loader-circle', neuf: 'download', ajour: 'circle-check', essai: 'sparkles' }[e]); b.createSpan({ text: n }); b.setAttribute('aria-label', { pose: T('Update in progress', 'Mise à jour en cours'), neuf: T('A new version of the vault is ready', 'Une nouvelle version du coffre est prête'), essai: T('You are on a free trial. Click to get the full vault.', 'Tu es en essai gratuit. Clique pour avoir le coffre complet.'), ajour: T('Your vault is up to date. Click to check again.', 'Ton coffre est à jour. Clique pour vérifier encore.') }[e]);
  }
  async controle() { // la clé est-elle toujours bonne, et y a-t-il une nouvelle version ?
    if (this.maj) return; this.maj = true;
    try { if (ADRESSE && (await demande('/check', { jeton: this.cle.cle })).bon === false) { this.etat.retire = true; await this.saveData(this.etat); this.ouvert = false; document.querySelector('.ton-maj')?.remove(); return await this.ferme(); } } catch (e) { console.warn('TON 618 Key', e.message); } finally { this.maj = false; }
    await this.regarde();
  }
  async regarde() { try { const d = await this.derniere(); if (d) this.neuf = d.version > this.etat.version ? d : null; this.bouton(); if (d && !this.neuf) this.biblio(d.biblio); return !!d; } catch (e) { console.warn('TON 618 Key', e.message); return false; } } // un fichier public : ne compte pas dans la limite de Cloudflare
  async demandeMaj() {
    if (this.pose_) return; const ok = this.neuf ? true : await this.regarde(); if (this.neuf) new Nouveau(this, this.neuf).open();
    else new Notice(ok ? T('Your vault is up to date.', 'Ton coffre est à jour.') : T('Could not check for updates. Try again later.', 'Impossible de vérifier les mises à jour. Réessaie plus tard.'));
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
  async partie(o) { const { F } = await ouvre(o, this.cle.contenu, true); if (F.some(([c]) => !enPlus(c))) throw new Error('The library file is damaged.'); return marquee({ F }, this.cle.id); }
  async biblio(B) { // B.parties : { fichier, empreinte, gros? }. « gros » : [[chemin, taille]] d'un paquet de la grande bibliothèque ; il n'est pas gardé une deuxième fois sur le disque
    if (!B || this.etat.biblio?.empreinte === B.empreinte || this.pose_ || (this.rates || 0) > 2) return; const N = T('Library', 'Bibliothèque'), dit = x => { this.pose_ = `${N} ${x}`; this.bouton(); }; dit('…');
    const fs = require('fs'), path = require('path'), a = this.app.vault.adapter, racine = a.getBasePath(), ici = n => path.join(racine, this.manifest.dir, `library-${n}.ton`), ATT = 901; // library-901… : téléchargé, pas encore posé
    try {
      const G = new Map(), avant = this.etat.biblio?.fichiers || {}, memes = this.etat.biblio?.notes === B.notes, tailles = L => L.every(([c, n]) => avant[c] === n && fs.existsSync(path.join(racine, c)) && fs.statSync(path.join(racine, c)).size === n);
      for (let i = 1; fs.existsSync(ici(i)); i++) G.set(hex(await sha(fs.readFileSync(ici(i)))), i); // une partie déjà là n'est ni téléchargée ni réécrite
      const plan = B.parties.map((p, i) => ({ ...p, i, vieux: G.get(p.empreinte), pose: !!p.gros && (this.etat.biblio?.gros || []).includes(p.empreinte) && tailles(p.gros) }));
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
      this.rates = 0; new Notice(memes ? T('The library is up to date.', 'La bibliothèque est à jour.') : T(`The library is ready: ${B.notes.toLocaleString('en')} notes. Search them from the home page.`, `La bibliothèque est prête : ${B.notes.toLocaleString('fr')} notes. Cherche dedans depuis l'accueil.`), 12000);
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
    this.vierge(noms); for (let i = 1; i < 9; i++) { const e = this.manifest.dir + `/essai-${i}.ton`; if (await a.exists(e)) await a.remove(e); }
    await this.pose(p, dit); Object.assign(this.etat, { cle: r.cle, licence: r.id, le: new Date().toISOString() }); for (const k of ['retire', 'essai', 'essaiFini', 'essaiCle']) delete this.etat[k]; await this.saveData(this.etat);
    new Notice(T('Vault unlocked. Reloading…', 'Coffre ouvert. Rechargement…')); setTimeout(() => this.app.commands.executeCommandById('app:reload'), 1200);
  }
};
