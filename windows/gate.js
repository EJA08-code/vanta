// Everything Vanta may ask Notion: reading, one new private page, and a journal inside a page it just made.
// The same rules as NotionGate in native/main.swift. Nothing here can edit or delete.
'use strict';
const API = 'https://api.notion.com', VERSION = '2026-03-11', made = new Set();
const plain = id => String(id).replace(/-/g, '').toLowerCase();
const only = (o, keys) => Object.keys(o).every(k => keys.includes(k));
function creates(path, body) {
  let j; try { j = JSON.parse(body); } catch { return false; }
  const p = j && !Array.isArray(j) && j.parent; if (!p || typeof p !== 'object') return false;
  if (path === '/v1/pages') return only(j, ['parent', 'icon', 'properties', 'children']) && only(p, ['type', 'workspace']) && p.workspace === true;
  if (path === '/v1/databases') return only(j, ['parent', 'title', 'is_inline', 'initial_data_source']) && only(p, ['type', 'page_id']) && typeof p.page_id === 'string' && made.has(plain(p.page_id));
  return false;
}
function allows(method, path, body = '') {
  path = String(path); const bare = path.split('?')[0];
  if (bare.includes('..') || bare.includes('//')) return false;
  if (method === 'GET') return /^\/v1\/blocks\/[0-9a-fA-F-]{32,36}\/children$/.test(bare) || /^\/v1\/data_sources\/[0-9a-fA-F-]{32,36}$/.test(bare) || bare === '/v1/users/me';
  if (method === 'POST') return bare === '/v1/search' || /^\/v1\/data_sources\/[0-9a-fA-F-]{32,36}\/query$/.test(bare) || (path === bare && creates(bare, body));
  return false;
}
function noteCreated(path, status, answer) { if (path !== '/v1/pages' || status !== 200) return; try { const id = JSON.parse(answer).id; if (id) made.add(plain(id)); } catch {} }
module.exports = { API, VERSION, allows, noteCreated };
