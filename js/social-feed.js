(() => {
  const root = document.querySelector('#damyeon-news');
  if (!root) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const revealObserver = !reducedMotion.matches && 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('news-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, {threshold:0.08}) : null;
  function reveal(element, delay = 0) {
    if (!revealObserver) return;
    element.style.setProperty('--news-reveal-delay', delay + 'ms');
    element.classList.add('news-reveal');
    revealObserver.observe(element);
  }
  root.querySelectorAll('h2, .news-intro, .news-heading').forEach(element => reveal(element));
  root.addEventListener('focusin', event => {
    const element = event.target.closest('.news-reveal');
    if (element) {
      element.classList.add('news-revealed');
      revealObserver?.unobserve(element);
    }
  });
  const safe = value => { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
  function render(name, source) {
    const grid = root.querySelector('[data-feed="' + name + '"]');
    const status = root.querySelector('[data-status="' + name + '"]');
    if (!source || source.status !== 'ok') {
      status.textContent = name === 'instagram' ? '' : '최신 글은 네이버 블로그에서 확인해 주세요.';
      return;
    }
    status.textContent = source.items.length ? '' : '새로운 소식을 준비하고 있습니다.';
    source.items.slice(0, name === 'blog' ? 3 : 6).forEach((item, index) => {
      const url = safe(item.url); if (!url) return;
      const link = document.createElement('a'); link.className = 'news-card'; link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      const img = document.createElement('img'); img.src = safe(item.image) || 'images/LOGO_1LOGO.webp'; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => { img.src = 'images/LOGO_1LOGO.webp'; img.classList.add('news-placeholder'); }, {once:true});
      const content = document.createElement('div'); content.className = 'news-card-content';
      const title = document.createElement('h4'); title.textContent = item.title;
      const excerpt = document.createElement('p'); excerpt.textContent = item.excerpt;
      content.append(title,excerpt);
      const date = new Date(item.date);
      if (item.date && !Number.isNaN(+date)) { const time = document.createElement('time'); time.dateTime = date.toISOString(); time.textContent = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul'}).format(date); content.append(time); }
      link.append(img,content); grid.append(link);
      reveal(link, window.matchMedia('(min-width: 768px)').matches ? (index % 3) * 120 : 0);
    });
  }
  fetch('/.netlify/functions/social-feed',{signal:AbortSignal.timeout(12000)})
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(data => { render('blog',data.blog); render('instagram',data.instagram); })
    .catch(() => { render('blog',null); render('instagram',null); });
})();
