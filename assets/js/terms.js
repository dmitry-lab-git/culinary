const TERMS_UI = {
  ru: {
    pageTitle: 'Условия использования сайта — Dmitry Lab Culinary',
    backBtn: '← Назад в каталог',
    tag: 'Документ',
    status: 'Действует',
    title: 'Условия использования сайта (Terms of Use)',
    authorLabel: 'Автор проекта',
    authorName: 'Мелихов Дмитрий',
    platformLabel: 'Платформа',
    dateLabel: 'Дата вступления в силу',
    dateDisplay: '08.12.2026',
    loading: 'Загрузка…',
    loadError: 'Ошибка загрузки документа.'
  },
  en: {
    pageTitle: 'Terms of Use — Dmitry Lab Culinary',
    backBtn: '← Back to catalog',
    tag: 'Document',
    status: 'Active',
    title: 'Terms of Use',
    authorLabel: 'Project Author',
    authorName: 'Dmitry Melikhov',
    platformLabel: 'Platform',
    dateLabel: 'Effective Date',
    dateDisplay: '12/08/2026',
    loading: 'Loading…',
    loadError: 'Failed to load document.'
  }
};

function getLang() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (urlLang === 'ru' || urlLang === 'en') {
    localStorage.setItem('dl_lang', urlLang);
    return urlLang;
  }
  return localStorage.getItem('dl_lang') === 'en' ? 'en' : 'ru';
}

function setLang(lang) {
  localStorage.setItem('dl_lang', lang);
  const url = new URL(window.location.href);
  url.searchParams.set('lang', lang);
  window.history.replaceState({}, '', url);
  renderTerms();
}

async function renderTerms() {
  const lang = getLang();
  const ui = TERMS_UI[lang];
  document.documentElement.lang = lang;
  document.title = ui.pageTitle;

  document.querySelectorAll('.lang-switch .btn[data-lang]').forEach((btn) => {
    const isActive = btn.dataset.lang === lang;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  const termsLink = document.getElementById('footer-terms-link');
  if (termsLink) {
    termsLink.href = 'terms.html?lang=' + lang;
    termsLink.textContent = lang === 'en' ? 'Terms of Use' : 'Условия использования';
  }

  const container = document.getElementById('post-container');
  if (!container) return;
  container.innerHTML = '<p class="mono">' + ui.loading + '</p>';

  try {
    const res = await fetch('content/' + lang + '/terms.html?v=2', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const bodyHtml = await res.text();

    container.innerHTML =
      '<header class="post-header">' +
        '<div class="meta-row post-meta-bar">' +
          '<a href="index.html?lang=' + lang + '" class="btn btn-back">' + ui.backBtn + '</a>' +
          '<span class="tag">' + ui.tag + '</span>' +
          '<span class="status">' + ui.status + '</span>' +
          '<span class="mono">2026-12-08</span>' +
        '</div>' +
        '<h1>' + ui.title + '</h1>' +
      '</header>' +
      '<article class="post-body">' +
        bodyHtml +
        '<div class="doc-colophon">' +
          '<p><strong>' + ui.authorLabel + ':</strong> ' + ui.authorName + '</p>' +
          '<p><strong>' + ui.platformLabel + ':</strong> Dmitry Lab Culinary</p>' +
          '<p><strong>' + ui.dateLabel + ':</strong> ' + ui.dateDisplay + '</p>' +
        '</div>' +
      '</article>';
  } catch (e) {
    container.innerHTML = '<div class="callout-caution"><p>' + ui.loadError + '</p></div>';
  }
}

document.addEventListener('DOMContentLoaded', renderTerms);
