// node --test: the rules for Notion, and the journal on disk
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), gate = require('./gate'), { Store } = require('./store');
const id = '0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d', other = '11111111-2222-4333-8444-555555555555', page = JSON.stringify({ parent: { type: 'workspace', workspace: true }, properties: {}, children: [] }), db = p => JSON.stringify({ parent: { type: 'page_id', page_id: p }, title: [], is_inline: true, initial_data_source: {} });
test('Notion: reads and two creations, nothing else', () => {
  const yes = (...a) => assert.equal(gate.allows(...a), true, a.join(' ')), no = (...a) => assert.equal(gate.allows(...a), false, a.join(' '));
  for (const p of ['/v1/users/me', `/v1/blocks/${id}/children?page_size=100`, `/v1/data_sources/${id}`]) yes('GET', p); for (const p of ['/v1/search', `/v1/data_sources/${id}/query`]) yes('POST', p, '{}');
  yes('POST', '/v1/pages', page); no('POST', '/v1/databases', db(id)); gate.noteCreated('/v1/pages', 400, `{"id":"${id}"}`); no('POST', '/v1/databases', db(id)); gate.noteCreated('/v1/pages', 200, `{"id":"${id}"}`); yes('POST', '/v1/databases', db(id)); no('POST', '/v1/databases', db(other));
  for (const b of ['', '{}', '[]', 'null', db(id), '{"parent":{"workspace":true,"page_id":"x"}}', '{"parent":{"workspace":true},"template":{}}']) no('POST', '/v1/pages', b);
  for (const m of ['PATCH', 'DELETE', 'PUT']) for (const p of [`/v1/pages/${id}`, `/v1/databases/${id}`, `/v1/blocks/${id}`, '/v1/pages', '/v1/databases']) no(m, p, page);
  for (const p of [`/v1/pages/${id}`, '/v1/comments', '/v1/data_sources', '/v1/pages?x=1', '/v1/../v1/pages', '/v1/pages/', '/v1/file_uploads']) no('POST', p, page); no('GET', '/v1/users');
});
test('Journal: saves, backs up, recovers and cleans up', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanta-')), s = new Store(dir), png = 'data:image/png;base64,' + Buffer.from('one picture').toString('base64');
  assert.equal(s.load(), null); const ref = s.saveImage(png); assert.match(ref, /^vanta-img:\/\/local\/[0-9a-f]{64}\.png$/); assert.equal(s.saveImage(png), ref); assert.equal(s.saveImage('data:text/html;base64,AAAA'), null);
  const j = JSON.stringify({ trades: [{ images: [ref] }], text: 'ñ “quoted” 📓' }); for (let d = 1; d <= 20; d++) s.save(j, new Date(2026, 0, d)); assert.equal(s.load(), j); assert.equal(s.daily().length, 14); assert.equal(s.daily()[0], 'journal-2026-01-07.json'); assert.throws(() => s.save('{broken'));
  fs.writeFileSync(s.journal, '{half'); assert.equal(s.load(), j); assert.ok(fs.readdirSync(dir).some(n => n.startsWith('journal.damaged-'))); s.save(j);
  const out = path.join(dir, 'out.json'); s.exportTo(out); assert.ok(fs.readFileSync(out, 'utf8').includes(png)); assert.equal(s.image('../journal.json'), null);
  const lone = s.saveImage('data:image/png;base64,' + Buffer.from('unused').toString('base64')).split('/').pop(); assert.equal(s.collect(), 0); assert.equal(s.collect(Date.now() + 8 * 864e5), 1); assert.equal(s.image(lone), null); assert.ok(s.image(ref.split('/').pop()));
  const to = path.join(dir, 'moved'); s.copyImagesTo(to); assert.ok(new Store(to).image(ref.split('/').pop())); fs.rmSync(dir, { recursive: true });
});
