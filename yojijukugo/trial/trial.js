(() => {
  'use strict';

  // App Store 公開後に、必要ならここへ App Store の URL を設定できる（未公開時は空のまま）。
  const APP_STORE_URL = 'https://apps.apple.com/jp/app/id6849852604';

  const root = document.getElementById('trial-app');
  const cta = document.getElementById('store-cta');
  if (!root || !cta) return;

  const state = {
    words: [],
    index: 0,
    read: new Set(),
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function isSafeHttpUrl(url) {
    if (typeof url !== 'string') return false;
    return url.startsWith('https://') || url.startsWith('http://');
  }

  function applyStoreUrlIfConfigured() {
    if (!isSafeHttpUrl(APP_STORE_URL)) return;
    document.querySelectorAll('[data-store-placeholder="true"]').forEach((node) => {
      const link = document.createElement('a');
      link.className = node.className;
      link.href = APP_STORE_URL;
      link.textContent = 'App Store で見る';
      node.replaceWith(link);
    });
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function selectIndex(nextIndex) {
    if (nextIndex < 0 || nextIndex >= state.words.length) return;
    state.index = nextIndex;
    state.read.add(nextIndex);
    try {
      history.replaceState(null, '', '#' + state.words[nextIndex].id);
    } catch (_) {
      // Ignore history errors on restricted origins.
    }
    render();
    const card = root.querySelector('.trial-card');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    const w = state.words[state.index];
    if (!w) return;
    clear(root);

    // Progress header
    const meta = el('div', 'trial-meta');
    meta.appendChild(el('span', 'sub', (state.index + 1) + ' / ' + state.words.length + ' 語'));
    meta.appendChild(el('span', 'sub', '既読 ' + state.read.size + ' / ' + state.words.length));
    root.appendChild(meta);

    const bar = el('div', 'progress-bar');
    const fill = el('div', 'progress-fill');
    fill.style.width = Math.round(((state.index + 1) / state.words.length) * 100) + '%';
    bar.appendChild(fill);
    root.appendChild(bar);

    // Quick jump pills
    const pills = el('div', 'word-pills');
    pills.setAttribute('role', 'tablist');
    pills.setAttribute('aria-label', '体験版の語を選ぶ');
    state.words.forEach((item, i) => {
      const btn = el('button', 'pill' + (state.read.has(i) ? ' read' : ''), item.word);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-current', i === state.index ? 'true' : 'false');
      btn.addEventListener('click', () => selectIndex(i));
      pills.appendChild(btn);
    });
    root.appendChild(pills);

    // Word card
    const card = el('article', 'card trial-card');

    const head = el('div', 'word-head');
    head.appendChild(el('div', 'word-reading', w.reading));
    head.appendChild(el('h2', 'word-title', w.word));
    head.appendChild(el('p', 'word-meaning', w.meaning));

    if (Array.isArray(w.themes) && w.themes.length) {
      const tags = el('div', 'tags');
      w.themes.forEach((t) => tags.appendChild(el('span', 'tag', t)));
      head.appendChild(tags);
    }
    card.appendChild(head);

    // Source / original quote
    if (w.source && (w.source.work || w.source.original || w.source.yomikudashi)) {
      const quote = el('div', 'quote');
      const srcLabel = [w.source.work, w.source.section].filter(Boolean).join(' ');
      if (srcLabel) quote.appendChild(el('div', 'eyebrow', '出典: ' + srcLabel));
      if (w.source.original) quote.appendChild(el('p', 'quote-orig', w.source.original));
      if (w.source.yomikudashi) quote.appendChild(el('p', 'quote-yomi', w.source.yomikudashi));
      card.appendChild(quote);
    }

    // Origin
    if (Array.isArray(w.origin) && w.origin.length) {
      const sec = el('section', 'prose');
      sec.appendChild(el('h3', '', '成り立ち'));
      w.origin.forEach((p) => sec.appendChild(el('p', '', p)));
      card.appendChild(sec);
    }

    // Usage
    if (w.usage && (w.usage.examples?.length || w.usage.notes?.length || w.usage.mistakes?.length)) {
      const sec = el('section', '');
      sec.style.marginTop = '18px';
      sec.appendChild(el('h3', '', '使い方'));
      if (Array.isArray(w.usage.examples)) {
        w.usage.examples.forEach((ex) => sec.appendChild(el('p', 'example', ex)));
      }
      if (Array.isArray(w.usage.notes) && w.usage.notes.length) {
        const ul = el('ul', 'list');
        ul.style.fontSize = '14px';
        w.usage.notes.forEach((n) => ul.appendChild(el('li', '', n)));
        sec.appendChild(ul);
      }
      if (Array.isArray(w.usage.mistakes) && w.usage.mistakes.length) {
        sec.appendChild(el('p', 'sub', 'よくある誤り・注意'));
        const ul = el('ul', 'list');
        ul.style.fontSize = '14px';
        w.usage.mistakes.forEach((m) => ul.appendChild(el('li', '', m)));
        sec.appendChild(ul);
      }
      card.appendChild(sec);
    }

    // Uncertain notes (reader-facing only; editorNotes excluded at export)
    if (Array.isArray(w.uncertain) && w.uncertain.length) {
      const box = el('div', 'uncertain');
      box.appendChild(el('strong', '', '諸説・補足'));
      const ul = el('ul', 'list');
      ul.style.marginTop = '6px';
      w.uncertain.forEach((u) => ul.appendChild(el('li', '', u)));
      box.appendChild(ul);
      card.appendChild(box);
    }

    // Refs
    if (Array.isArray(w.refs) && w.refs.length) {
      const refs = el('div', 'refs');
      refs.appendChild(el('strong', '', '参考資料'));
      const ul = el('ul', '');
      w.refs.forEach((r) => {
        if (!isSafeHttpUrl(r.url)) return;
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = r.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = r.title || r.url;
        li.appendChild(a);
        ul.appendChild(li);
      });
      if (ul.children.length) {
        refs.appendChild(ul);
        card.appendChild(refs);
      }
    }

    // Prev / Next navigation
    const nav = el('div', 'trial-nav');
    const prevBtn = el('button', 'btn ghost', '前の語');
    prevBtn.type = 'button';
    prevBtn.disabled = state.index === 0;
    prevBtn.addEventListener('click', () => selectIndex(state.index - 1));
    nav.appendChild(prevBtn);

    if (state.index < state.words.length - 1) {
      const nextBtn = el('button', 'btn', '次の語へ');
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', () => selectIndex(state.index + 1));
      nav.appendChild(nextBtn);
    } else {
      const finishBtn = el('button', 'btn', 'iPhone アプリの案内へ');
      finishBtn.type = 'button';
      finishBtn.addEventListener('click', () => {
        cta.hidden = false;
        cta.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      nav.appendChild(finishBtn);
    }
    card.appendChild(nav);
    root.appendChild(card);

    // Show App Store CTA automatically on the last word or once all 20 words are opened.
    cta.hidden = !(state.index === state.words.length - 1 || state.read.size === state.words.length);
  }

  async function init() {
    applyStoreUrlIfConfigured();
    try {
      const res = await fetch('./words.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.words) || !data.words.length) {
        throw new Error('Empty words data');
      }
      state.words = data.words;
      const hashId = location.hash ? location.hash.slice(1) : '';
      const found = state.words.findIndex((w) => w.id === hashId);
      state.index = found >= 0 ? found : 0;
      state.read.add(state.index);
      render();
    } catch (err) {
      clear(root);
      const card = el('div', 'card');
      card.appendChild(el('p', 'sub', '体験版データの読み込みに失敗しました。ローカルファイル（file://）ではなく HTTP サーバー経由で開いてください。'));
      root.appendChild(card);
    }
  }

  init();
})();
