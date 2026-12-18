// The journal on disk: one JSON file, screenshots beside it, and the newest 14 daily backups.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const TYPES = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };
const REF = /vanta-img:\/\/local\/([0-9a-f]{64}\.(?:jpg|png|gif|webp))/g, NAME = /^[0-9a-f]{64}\.(jpg|png|gif|webp)$/;
const valid = t => { try { JSON.parse(t); return true; } catch { return false; } };
const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const list = d => { try { return fs.readdirSync(d); } catch { return []; } };
/* a full copy first, then swapped in, so a crash never leaves half a journal. Antivirus can hold a file for a moment. */
function writeSafely(file, data) {
  const tmp = file + '.new'; fs.writeFileSync(tmp, data);
  for (let i = 0; ; i++) try { return fs.renameSync(tmp, file); } catch (e) { if (i > 8 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); }
}
class Store {
  constructor(dir) { this.dir = dir; this.journal = path.join(dir, 'journal.json'); this.images = path.join(dir, 'images'); this.backups = path.join(dir, 'backups'); }
  daily() { return list(this.backups).filter(n => /^journal-.*\.json$/.test(n)).sort(); }
  load() {
    const t = read(this.journal); if (t !== null && valid(t)) return t;
    if (t !== null) try { fs.renameSync(this.journal, path.join(this.dir, `journal.damaged-${Math.floor(Date.now() / 1000)}.json`)); } catch {}
    for (const n of this.daily().reverse()) { const b = read(path.join(this.backups, n)); if (b !== null && valid(b)) return b; }
    return null;
  }
  save(json, now = new Date()) {
    if (!valid(json)) throw new Error('nothing to save');
    fs.mkdirSync(this.backups, { recursive: true }); writeSafely(this.journal, json);
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-'), today = path.join(this.backups, `journal-${day}.json`);
    if (fs.existsSync(today)) return;
    writeSafely(today, json); for (const n of this.daily().slice(0, -14)) fs.rmSync(path.join(this.backups, n), { force: true });
  }
  saveImage(url) {
    const m = /^data:(image\/[a-z]+);base64,(.+)$/s.exec(String(url)), ext = m && Object.keys(TYPES).find(k => TYPES[k] === m[1]); if (!ext) return null;
    const data = Buffer.from(m[2], 'base64'); if (!data.length) return null;
    const name = crypto.createHash('sha256').update(data).digest('hex') + '.' + ext, f = path.join(this.images, name);
    fs.mkdirSync(this.images, { recursive: true }); if (!fs.existsSync(f)) writeSafely(f, data); return 'vanta-img://local/' + name;
  }
  image(name) { if (!NAME.test(name)) return null; try { return { data: fs.readFileSync(path.join(this.images, name)), type: TYPES[name.split('.')[1]] }; } catch { return null; } }
  exportTo(file) { const t = read(this.journal); if (t === null) throw new Error('There is no journal to export yet.'); fs.writeFileSync(file, t.replace(REF, (ref, n) => { const i = this.image(n); return i ? `data:${i.type};base64,${i.data.toString('base64')}` : ref; })); }
  /* only screenshots that neither the journal nor any backup names, and that are over a week old */
  collect(now = Date.now()) {
    const files = list(this.images).filter(n => NAME.test(n)); if (!files.length || !fs.existsSync(this.journal)) return 0;
    const used = new Set(); for (const f of [this.journal, ...list(this.backups).filter(n => n.endsWith('.json')).map(n => path.join(this.backups, n))]) { const t = read(f); if (t === null) return 0; for (const m of t.matchAll(REF)) used.add(m[1]); }
    let gone = 0; for (const n of files) if (!used.has(n)) try { const f = path.join(this.images, n); if (fs.statSync(f).mtimeMs < now - 7 * 864e5) { fs.rmSync(f); gone++; } } catch {}
    return gone;
  }
  copyImagesTo(dir) { const to = path.join(dir, 'images'); fs.mkdirSync(to, { recursive: true }); for (const n of list(this.images)) { const t = path.join(to, n); if (!fs.existsSync(t)) fs.copyFileSync(path.join(this.images, n), t); } }
}
module.exports = { Store, TYPES };
