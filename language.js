// Static bilingual view. No network calls or contributor data collection.
(() => {
  const languages = ['en', 'ja'];
  const show = lang => {
    if (!languages.includes(lang)) lang = 'en';
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-language]').forEach(el => {
      el.hidden = el.dataset.language !== lang;
    });
    languages.forEach(l => {
      const link = document.getElementById('switch-' + l);
      if (l === lang) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
      link.href = '?lang=' + l + location.hash;
    });
  };
  const fromUrl = () => show(new URLSearchParams(location.search).get('lang') || 'en');
  fromUrl();
  languages.forEach(lang => document.getElementById('switch-' + lang).addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', '?lang=' + lang + location.hash);
    show(lang);
  }));
  window.addEventListener('popstate', fromUrl);
  window.addEventListener('hashchange', fromUrl);
})();
