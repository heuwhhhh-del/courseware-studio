// Search section: web results (left) + an AI answer with sources (right), Google-style.
// Tabs search other platforms too (YouTube, Reddit, GitHub, Wikipedia, news) through the server.
import { $, esc, getJson, toast } from './app.js';
import { jr } from './jr.js';

const CHIPS = ['cobot safety ISO 10218', 'Move Joint vs Move Line', 'OnRobot RG2 gripper', 'cobot pick and place examples', 'MBO techniek lesmateriaal robotica', 'collaborative robot risk assessment'];
const TABS = [['all', 'All'], ['youtube', 'YouTube'], ['reddit', 'Reddit'], ['github', 'GitHub'], ['wikipedia', 'Wikipedia'], ['news', 'News']];
let current = { q: '', page: 0, ch: 'all' };

export function initSearch() {
  $('#searchChips').innerHTML = CHIPS.map((c) => `<button type="button">${esc(c)}</button>`).join('');
  $('#searchChips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('#q').value = b.textContent; run(b.textContent, 0, current.ch); } });
  $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); run($('#q').value.trim(), 0, current.ch); });
  $('#searchResults').addEventListener('click', (e) => {
    const p = e.target.closest('[data-page]');
    if (p) run(current.q, Number(p.dataset.page), current.ch);
    const t = e.target.closest('[data-ch]');
    if (t) run(current.q, 0, t.dataset.ch);
  });
}

const tabsHtml = (q, ch) => `<div class="results-tabs" role="tablist">${TABS.map(([id, label]) => `<button type="button" role="tab" data-ch="${id}" class="${id === ch ? 'on' : ''}" aria-selected="${id === ch}">${label}</button>`).join('')}<a href="https://scholar.google.com/scholar?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Scholar (APA sources)</a><a href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Images</a></div>`;
const linkHtml = (l) => `<div class="res${l.thumb ? ' has-thumb' : ''}">${l.thumb ? `<a class="thumb" href="${esc(l.url)}" target="_blank" rel="noopener"><img src="${esc(l.thumb)}" alt="" loading="lazy"></a>` : ''}<div><div class="host"><img src="https://icons.duckduckgo.com/ip3/${esc(l.host)}.ico" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span>${esc(l.host)}</span>${l.meta ? `<span class="muted small">${esc(l.meta)}</span>` : ''}</div><h3><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a></h3><p>${esc(l.snippet)}</p></div></div>`;

async function run(q, page, ch = 'all') {
  if (!q) return;
  current = { q, page, ch };
  $('#searchHero').classList.add('compact');
  const withAi = ch === 'all' && $('#qAi').checked && page === 0;
  $('#searchResults').innerHTML = `<div>${tabsHtml(q, ch)}${'<div class="shimmer"></div>'.repeat(6)}</div>${withAi ? '<aside class="ai-card"><h2>AI answer</h2><div class="shimmer"></div><div class="shimmer"></div><div class="shimmer" style="width:70%"></div></aside>' : '<aside></aside>'}`;
  jr.line(ch === 'all' ? 'searching' : 'tab');
  try {
    if (ch !== 'all') {
      const r = await getJson(`/api/search/platform?ch=${ch}&q=${encodeURIComponent(q)}`);
      const list = r.items.length ? r.items.map(linkHtml).join('') : '<p class="muted">Nothing found here. Try other words or another tab.</p>';
      $('#searchResults').innerHTML = `<div>${tabsHtml(q, ch)}<p class="muted small">${r.items.length} results for “${esc(q)}”</p>${list}</div><aside></aside>`;
      return;
    }
    const r = await getJson(`/api/search?q=${encodeURIComponent(q)}&page=${page}&ai=${withAi ? 1 : 0}`);
    const links = r.links.length ? r.links.map(linkHtml).join('')
      : `<p class="muted">No links found${r.linkError ? ` (${esc(r.linkError)})` : ''}. Try other words or another tab.</p>`;
    const pager = `<div class="pager">${page > 0 ? `<button class="btn btn-ghost" data-page="${page - 1}">Previous</button>` : ''}${r.links.length ? `<button class="btn btn-ghost" data-page="${page + 1}">More results</button>` : ''}</div>`;
    let ai = '<aside></aside>';
    if (withAi && r.ai) {
      ai = r.ai.error ? '<aside class="ai-card"><h2>AI answer</h2><p class="muted">No AI answer right now. The links on the left still work.</p></aside>'
        : `<aside class="ai-card"><h2>AI answer</h2><div class="body">${window.marked.parse(r.ai.text || '')}</div>${r.ai.sources?.length ? `<div class="srcs">${r.ai.sources.slice(0, 8).map((s) => `<a href="${esc(s.uri)}" target="_blank" rel="noopener" title="${esc(s.title)}">${esc(s.title)}</a>`).join('')}</div>` : ''}<p class="muted small">AI answers can be wrong. Check machine values in Track 1 or the manual.</p></aside>`;
    }
    $('#searchResults').innerHTML = `<div>${tabsHtml(q, ch)}<p class="muted small">Results for “${esc(q)}”${page ? `, page ${page + 1}` : ''}</p>${links}${pager}</div>${ai}`;
  } catch (e) {
    toast(e.message, true);
    $('#searchResults').innerHTML = `<div>${tabsHtml(q, ch)}<p class="muted">Search failed: ${esc(e.message)}</p></div><aside></aside>`;
  }
}
