// Web search for the Search section.
// Links: Bing / DuckDuckGo result pages (no key needed). Answer: an AI overview with sources,
// from Gemini + Google Search grounding when Gemini is ready, else Mistral with its web_search tool (which also gives the links).
import { execFile } from 'node:child_process';
import { config, generateText, resting } from './providers.js';

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '').trim();

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9' };

// Bing wraps links as bing.com/ck/a?...&u=a1<base64url>. Unwrap them to the real page.
function unwrap(href) {
  href = href.replace(/&amp;/g, '&');
  const m = href.match(/[?&]u=a1([^&]+)/);
  if (m) { try { return Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); } catch { /* keep */ } }
  return href;
}

async function bingLinks(q, page) {
  const res = await fetch(`https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=en&cc=NL${page ? `&first=${page * 10 + 1}` : ''}`, { headers: UA, signal: AbortSignal.timeout(15000) });
  const html = await res.text();
  const out = [];
  for (const b of html.split('class="b_algo"').slice(1)) {
    const a = b.match(/<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) continue;
    const href = unwrap(a[1]);
    let host = '';
    try { host = new URL(href).hostname.replace(/^www\./, ''); } catch { continue; }
    const p = b.match(/<p[^>]*>([\s\S]*?)<\/p>/) || b.match(/class="b_lineclamp[^"]*"[^>]*>([\s\S]*?)<\/(?:p|div)>/);
    out.push({ title: decode(a[2]), url: href, host, snippet: p ? decode(p[1]).replace(/^Web\s*/, '').slice(0, 300) : '' });
  }
  return out;
}

async function ddgLinks(q, page) {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}${page ? `&s=${page * 30}` : ''}`;
  const html = await new Promise((ok, fail) => execFile('curl', ['-s', '-L', '--max-time', '15', '-A', 'Mozilla/5.0', url], { maxBuffer: 5e6 }, (e, o) => (e ? fail(e) : ok(o))));
  const out = [];
  for (const b of html.split('class="result results_links').slice(1)) {
    const a = b.match(/class="result__a" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) continue;
    let href = a[1];
    const u = href.match(/uddg=([^&]+)/);
    if (u) href = decodeURIComponent(u[1]);
    if (href.startsWith('//')) href = `https:${href}`;
    let host = '';
    try { host = new URL(href).hostname.replace(/^www\./, ''); } catch { continue; }
    const snip = b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
    out.push({ title: decode(a[2]), url: href, host, snippet: snip ? decode(snip[1]) : '' });
  }
  return out;
}

// Real result links. Bing first, DuckDuckGo as backup (both need no key).
export async function webLinks(q, page = 0) {
  let links = [];
  try { links = await bingLinks(q, page); } catch { /* try next */ }
  if (!links.length) { try { links = await ddgLinks(q, page); } catch { /* none */ } }
  return links.filter((l) => !/bing\.com|duckduckgo\.com/.test(l.host)).slice(0, 12);
}

// Mistral web search (Brave index behind it). Returns the result pages it read + a short answer with sources.
async function mistralSearch(q, more = false) {
  const key = config().mistral.key;
  const res = await fetch('https://api.mistral.ai/v1/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.MISTRAL_SEARCH_MODEL || 'mistral-medium-latest',
      instructions: `Always use the web_search tool first${more ? ' and search twice with different words to find more pages' : ''}. Then answer for a vocational teacher in simple English: max 140 words, short paragraphs or bullets. Cite sources.`,
      inputs: q,
      tools: [{ type: 'web_search' }],
      store: false,
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`mistral search ${res.status}`);
  const j = await res.json();
  const links = []; const seen = new Set();
  for (const o of j.outputs || []) {
    if (o.type !== 'tool.execution') continue;
    let found = {};
    try { found = JSON.parse(o.info?.result || o.result || '{}'); } catch { continue; }
    for (const v of Object.values(found)) {
      if (!v?.url || seen.has(v.url)) continue;
      seen.add(v.url);
      let host = '';
      try { host = new URL(v.url).hostname.replace(/^www\./, ''); } catch { continue; }
      links.push({ title: decode(v.title || v.url), url: v.url, host, snippet: decode(v.description || (v.snippets || [])[0] || '').slice(0, 300) });
    }
  }
  const msg = (j.outputs || []).filter((o) => o.type === 'message.output').pop();
  let text = ''; const sources = [];
  if (typeof msg?.content === 'string') text = msg.content;
  else for (const c of msg?.content || []) {
    if (c.type === 'text') text += c.text;
    if (c.type === 'tool_reference' && c.url && !sources.some((x) => x.uri === c.url)) sources.push({ title: c.title || c.url, uri: c.url });
  }
  return { text, sources, links, provider: 'mistral' };
}

// One search: links + (optional) AI answer.
// Mistral gives both in one call. Gemini (Google Search) gives the better answer when its key works.
// Bing / DuckDuckGo pages are the backup for links.
export async function searchAll(q, page = 0, withAi = true) {
  const c = config();
  let links = []; let ai = null; let m = null;
  if (c.mistral.key && !resting('mistral')) {
    try { m = await mistralSearch(q, page > 0); links = m.links; } catch { /* backup below */ }
  }
  if (withAi) {
    if (c.gemini.key && !resting('gemini')) {
      try {
        const r = await generateText('gemini', { system: 'You are a search assistant for vocational teachers. Answer in simple English, max 140 words. Cite sources.', user: q, search: true }, { strict: true });
        ai = { text: r.text, sources: r.sources, provider: 'gemini' };
      } catch { /* next */ }
    }
    if (!ai && m?.text) ai = { text: m.text, sources: m.sources, provider: 'mistral' };
    if (!ai) {
      try {
        const r = await generateText('auto', { system: 'Answer in simple English, max 120 words. Say that the answer is not checked against live web pages.', user: q });
        ai = { text: r.text, sources: [], provider: r.provider };
      } catch (e) { ai = { error: e.message }; }
    }
  }
  if (!links.length || page > 0) {
    const extra = await webLinks(q, page).catch(() => []);
    links = [...links, ...extra.filter((x) => !links.some((l) => l.url === x.url))];
  }
  return { links: links.slice(0, 15), ai };
}

// ---------- Search on other platforms (YouTube, Reddit, GitHub, Wikipedia, web) through Agent Reach ----------
// Agent Reach is a read-only CLI on this computer. It never logs in or posts anything.
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const REACH = process.env.AGENT_REACH_PATH || path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'agent-reach.exe' : 'agent-reach');
export const PLATFORMS = {
  web: { label: 'Web', args: (q) => ['web', 'search', q] },
  youtube: { label: 'YouTube', args: (q) => ['youtube', 'search', q] },
  reddit: { label: 'Reddit', args: (q) => ['reddit', 'search', q] },
  github: { label: 'GitHub', args: (q) => ['github', 'search', q] },
  wikipedia: { label: 'Wikipedia', args: (q) => ['web', 'search', `${q} site:wikipedia.org`] },
  news: { label: 'News', args: (q) => ['web', 'search', `${q} news ${new Date().getFullYear()}`] },
};
export function reachReady() { return fs.existsSync(REACH); }

export function platformSearch(ch, q, limit = 8) {
  const p = PLATFORMS[ch];
  if (!p) return Promise.reject(new Error('Unknown platform'));
  if (!reachReady()) return Promise.reject(new Error('Agent Reach is not installed on this computer'));
  return new Promise((resolve, reject) => {
    execFile(REACH, [...p.args(String(q).slice(0, 200)), '--limit', String(limit)], { timeout: 60000, maxBuffer: 8 * 1024 * 1024, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, stdout) => {
      let j;
      try { j = JSON.parse(String(stdout).trim().split('\n').filter((l) => l.startsWith('{')).pop() || '{}'); } catch { j = {}; }
      if (!j.ok) return reject(new Error(j.error?.message || err?.message || 'No results'));
      resolve((j.items || []).map((it) => {
        let host = ''; try { host = new URL(it.url).hostname.replace(/^www\./, ''); } catch { /* skip */ }
        const raw = it.raw || {};
        const meta = [it.author, raw.duration ? `${Math.floor(raw.duration / 60)}:${String(raw.duration % 60).padStart(2, '0')}` : '', raw.view_count ? `${raw.view_count.toLocaleString('en')} views` : '', raw.stargazers_count != null ? `${raw.stargazers_count} stars` : '', it.published_at ? String(it.published_at).slice(0, 10) : ''].filter(Boolean).join(', ');
        const yt = /youtube\.com\/watch\?v=([\w-]{6,})/.exec(it.url || '');
        return { title: it.title || it.url, url: it.url, host, meta, snippet: String(it.text || '').replace(/[#*>]/g, '').replace(/\s+/g, ' ').slice(0, 260), thumb: yt ? `https://i.ytimg.com/vi/${yt[1]}/mqdefault.jpg` : '' };
      }));
    });
  });
}
