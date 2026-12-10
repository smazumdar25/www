/*
  Publications, kept up to date from ORCID.

  How it works
  - The list written in index.html shows first. It is also what search
    engines and visitors without JavaScript see.
  - This script then reads your public ORCID record in the visitor's
    browser (ORCID allows this, no server needed) and adds every work
    that is not already in the hand-written list.
  - When a work is in both places, the hand-written version wins, so you
    can still correct a venue or title by editing index.html.
  - Results are cached in the browser for 12 hours.
  - If ORCID cannot be reached, the hand-written list simply stays.

  To hide an ORCID work from the site, add its DOI, arXiv id or a part of
  its title to HIDE below.
*/

(() => {
  'use strict';

  const ORCID_ID = '0009-0006-3521-9557';
  const OWNER_LAST_NAME = 'mazumdar';
  const OWNER_FIRST_INITIAL = 's';
  const CACHE_KEY = 'orcid-works-v1';
  const CACHE_HOURS = 12;

  const HIDE = [
    // examples: '10.13140/rg.2.2.21326.68161', 'arxiv:2609.27819', 'learning evolution'
  ];

  const SECTION_ORDER = ['Journal', 'Patent', 'Conference', 'Book', 'Book Chapter', 'arXiv', 'Other'];

  const TYPE_MAP = {
    'journal-article': 'Journal',
    'conference-paper': 'Conference',
    'conference-abstract': 'Conference',
    'conference-poster': 'Conference',
    'patent': 'Patent',
    'book': 'Book',
    'edited-book': 'Book',
    'book-chapter': 'Book Chapter',
    'preprint': 'arXiv',
    'working-paper': 'arXiv'
  };

  const API = `https://pub.orcid.org/v3.0/${ORCID_ID}`;

  /* ---------- helpers ---------- */

  const esc = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));

  const squash = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with', 'via']);

  // "HANDHELD DEVICE FOR REAL-TIME AI" -> "Handheld Device for Real-Time AI".
  // Each part around a colon is checked on its own, then common acronyms are restored.
  const ACRONYMS = { ai: 'AI', iot: 'IoT', ml: 'ML', dl: 'DL', cv: 'CV', nlp: 'NLP', llm: 'LLM' };
  const fixCaps = (text) =>
    String(text || '')
      .split(/(:\s*)/)
      .map((part) => (/^:\s*$/.test(part) ? part : fixCapsPart(part)))
      .join('')
      .replace(/\b(Ai|Iot|Ml|Dl|Nlp|Llm)\b/g, (word) => ACRONYMS[word.toLowerCase()]);

  const fixCapsPart = (text) => {
    const value = String(text || '').trim();
    const letters = value.replace(/[^A-Za-z]/g, '');
    if (!letters || letters !== letters.toUpperCase()) return value;

    return value
      .split(/\s+/)
      .map((word, index) =>
        word
          .split('-')
          .map((part) => {
            const lower = part.toLowerCase();
            if (index > 0 && SMALL_WORDS.has(lower)) return lower;
            if (/^[A-Z]{2,3}$/.test(part) && !SMALL_WORDS.has(lower)) return part; // AI, IOT, 6G
            return lower.charAt(0).toUpperCase() + lower.slice(1);
          })
          .join('-')
      )
      .join(' ');
  };

  // "Rakesh, Vineet Kumar" / "Vineet Kumar Rakesh" / "SOUMYA MAZUMDAR" -> "V. K. Rakesh"
  const formatName = (raw) => {
    let name = String(raw || '')
      .replace(/\b(prof|dr|mr|ms|mrs)\.?/gi, '')
      .replace(/[()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!name) return null;

    let first;
    let last;

    if (name.includes(',')) {
      [last, first] = name.split(',').map((part) => part.trim());
    } else {
      const parts = name.split(' ');
      last = parts.pop();
      first = parts.join(' ');
    }

    last = fixCaps(last);
    if (last === last.toLowerCase()) last = last.charAt(0).toUpperCase() + last.slice(1);

    const initials = String(first || '')
      .split(/[\s.]+/)
      .filter(Boolean)
      .map((part) => `${part.charAt(0).toUpperCase()}.`)
      .join(' ');

    const display = initials ? `${initials} ${last}` : last;
    const isOwner =
      last.toLowerCase() === OWNER_LAST_NAME &&
      (!initials || initials.toLowerCase().startsWith(OWNER_FIRST_INITIAL));

    return isOwner ? `<b>${esc(display)}</b>` : esc(display);
  };

  const joinAuthors = (names) => {
    const list = names.filter(Boolean);
    if (list.length <= 1) return list.join('');
    if (list.length === 2) return `${list[0]} &amp; ${list[1]}`;
    return `${list.slice(0, -1).join(', ')}, &amp; ${list[list.length - 1]}`;
  };

  const arxivFrom = (text) => {
    const match = String(text || '').match(/(?:arxiv[.:/]|abs\/)(\d{4}\.\d{4,5})/i);
    return match ? match[1] : null;
  };

  const keysForLinks = (links) => {
    const keys = [];
    links.forEach((href) => {
      const arxiv = arxivFrom(href);
      if (arxiv) keys.push(`arxiv:${arxiv}`);
      const doi = String(href).match(/10\.\d{4,9}\/[^\s"<>]+/i);
      if (doi && !/^10\.48550\//i.test(doi[0])) keys.push(`doi:${doi[0].toLowerCase().replace(/[.,;]+$/, '')}`);
    });
    return keys;
  };

  /* ---------- hand-written entries ---------- */

  const readManualEntries = (section) =>
    Array.from(section.querySelectorAll('.pub-list li')).map((li) => {
      const text = li.textContent.replace(/\s+/g, ' ');
      const title = (text.match(/[“"](.+?)[,.]?[”"]/) || [])[1] || li.querySelector('i')?.textContent || '';
      const years = text.match(/\b20\d{2}\b/g) || [];
      const patent = (text.match(/Patent No\.?\s*([\d\s–-]+)/i) || [])[1];
      const keys = keysForLinks(Array.from(li.querySelectorAll('a')).map((a) => a.href));
      if (patent) keys.push(`pat:${patent.replace(/\D/g, '')}`);

      return {
        type: li.dataset.type || 'Other',
        year: years.length ? Math.max(...years.map(Number)) : 0,
        html: li.innerHTML,
        title: squash(title),
        keys
      };
    });

  /* ---------- ORCID ---------- */

  const fetchJSON = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`ORCID ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };

  const loadOrcidWorks = async () => {
    const summary = await fetchJSON(`${API}/works`);
    const codes = (summary.group || [])
      .map((group) => group['work-summary']?.[0]?.['put-code'])
      .filter(Boolean);

    const works = [];
    for (let i = 0; i < codes.length; i += 100) {
      const bulk = await fetchJSON(`${API}/works/${codes.slice(i, i + 100).join(',')}`);
      (bulk.bulk || []).forEach((item) => { if (item.work) works.push(item.work); });
    }
    return works;
  };

  const toEntry = (work) => {
    const ids = work['external-ids']?.['external-id'] || [];
    const idOf = (type) => ids.find((id) => id['external-id-type'] === type)?.['external-id-value'];

    const rawDoi = idOf('doi');
    const doi = rawDoi && !/^10\.48550\//i.test(rawDoi) ? rawDoi : null;
    const arxiv = arxivFrom(rawDoi) || arxivFrom(idOf('arxiv')) || arxivFrom(work.url?.value);
    const patent = idOf('pat');

    const title = fixCaps(work.title?.title?.value || '');
    const subtitle = fixCaps(work.title?.subtitle?.value || '');
    let venue = fixCaps(work['journal-title']?.value || '');
    if (/^arxiv/i.test(venue) || (!venue && arxiv)) venue = 'arXiv Preprint';
    if (venue === 'RG') venue = 'ResearchGate';

    const year = Number(work['publication-date']?.year?.value) || 0;
    const type = TYPE_MAP[work.type] || 'Other';
    const authors = joinAuthors(
      (work.contributors?.contributor || []).map((c) => formatName(c['credit-name']?.value))
    );

    const parts = [];
    if (authors) parts.push(`${authors},`);
    parts.push(`“${esc(title)}${subtitle ? `: ${esc(subtitle)}` : ''},”`);
    if (type === 'Patent') {
      if (patent) parts.push(`Patent No. ${esc(patent)},`);
      if (venue) parts.push(`${esc(venue)},`);
    } else if (venue) {
      parts.push(`${type === 'Book Chapter' ? 'in ' : ''}<i>${esc(venue)}</i>,`);
    }
    parts.push(year ? `${year}.` : '');

    let link = '';
    if (doi) {
      link = `doi:<a href="https://doi.org/${esc(doi)}" target="_blank" rel="noopener noreferrer">${esc(doi)}</a>`;
    } else if (arxiv) {
      link = `arXiv:<a href="https://arxiv.org/abs/${esc(arxiv)}" target="_blank" rel="noopener noreferrer">${esc(arxiv)}</a>`;
    } else if (work.url?.value) {
      link = `<a href="${esc(work.url.value)}" target="_blank" rel="noopener noreferrer">Link</a>`;
    }

    const keys = [];
    if (doi) keys.push(`doi:${doi.toLowerCase()}`);
    if (arxiv) keys.push(`arxiv:${arxiv}`);
    if (patent) keys.push(`pat:${patent.replace(/\D/g, '')}`);

    return {
      type,
      year,
      html: `${parts.filter(Boolean).join(' ')} ${link}`.trim(),
      title: squash(title),
      keys
    };
  };

  /* ---------- merge + render ---------- */

  const sameTitle = (a, b) =>
    a && b && (a === b || (Math.min(a.length, b.length) >= 24 && (a.includes(b) || b.includes(a))));

  const isHidden = (entry) =>
    HIDE.some((rule) => {
      const value = String(rule).toLowerCase().trim();
      return entry.keys.includes(value) ||
        entry.keys.includes(`doi:${value}`) ||
        (value.length > 6 && entry.title.includes(squash(value)));
    });

  const merge = (manual, orcid) => {
    const added = orcid.filter((entry) =>
      !isHidden(entry) &&
      !manual.some((m) =>
        m.keys.some((key) => entry.keys.includes(key)) || sameTitle(m.title, entry.title)
      )
    );
    return { all: manual.concat(added), added: added.length };
  };

  const render = (section, entries, syncedAt) => {
    const groups = new Map();
    entries.forEach((entry) => {
      if (!groups.has(entry.type)) groups.set(entry.type, []);
      groups.get(entry.type).push(entry);
    });

    const order = SECTION_ORDER.concat([...groups.keys()].filter((k) => !SECTION_ORDER.includes(k)));

    let html = '';
    order.forEach((type) => {
      const list = groups.get(type);
      if (!list || !list.length) return;
      list.sort((a, b) => b.year - a.year);
      html += `<h3 class="year-heading">${esc(type)}</h3><ul class="pub-list">`;
      list.forEach((entry) => {
        html += `<li data-type="${esc(entry.type)}">${entry.html}</li>`;
      });
      html += '</ul>';
    });

    if (syncedAt) {
      const date = new Date(syncedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      html += `<p class="pub-sync">Synced with <a href="https://orcid.org/${ORCID_ID}" target="_blank" rel="noopener noreferrer">ORCID</a> on ${date}</p>`;
    }

    section.innerHTML = html;
  };

  const readCache = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Array.isArray(cached.entries)) return cached;
    } catch (e) {}
    return null;
  };

  const writeCache = (entries) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), entries }));
    } catch (e) {}
  };

  const start = async () => {
    const section = document.querySelector('article.publications .yearwise');
    if (!section) return;

    const manual = readManualEntries(section);
    const cached = readCache();

    if (cached) render(section, merge(manual, cached.entries).all, cached.time);

    const fresh = cached && Date.now() - cached.time < CACHE_HOURS * 3600 * 1000;
    if (fresh) return;

    // the network sync waits until the browser is idle so it never competes with the first paint
    const sync = async () => {
      try {
        const entries = (await loadOrcidWorks()).map(toEntry).filter((e) => e.title);
        writeCache(entries);
        render(section, merge(manual, entries).all, Date.now());
      } catch (error) {
        // ORCID unreachable: keep whatever is already on the page
        console.warn('Publications: ORCID sync skipped.', error);
      }
    };

    if ('requestIdleCallback' in window) requestIdleCallback(sync, { timeout: 2000 });
    else setTimeout(sync, 200);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
