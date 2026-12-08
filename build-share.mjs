import fs from 'fs';
import path from 'path';

const BASE_DIR = '.';
const SHARE_DIR = path.join(BASE_DIR, 'share');
const indexData = JSON.parse(fs.readFileSync(path.join(BASE_DIR, 'content/index.json'), 'utf8'));

const UI = {
  ru: {
    shareLabel: 'Поделиться ссылкой',
    copiedLabel: 'Ссылка скопирована',
    backLabel: '← Интерактивная версия',
    catalogLabel: 'Каталог',
    shareNotice: 'Автономная версия документа — собрана для удобного обмена ссылкой и разбора с AI-ассистентом.',
    authorLabel: 'Автор',
    sourceRecipeLabel: 'Исходная рецептура',
    platformLabel: 'Платформа',
    publicationVersionLabel: 'Версия публикации',
    publicationDateLabel: 'Дата публикации',
    aiAccordionTitle: 'Дополнительные возможности: разбор рецепта с помощью AI-ассистента',
    aiAccordionBody: [
      'Данная публикация содержит расширенное описание рецептуры, ингредиентов и технологических процессов.',
      'Для более подробного изучения материала вы можете скопировать ссылку на эту страницу и передать её любому AI-ассистенту, поддерживающему работу с веб-ссылками. Это позволит задавать дополнительные вопросы, получать пояснения к отдельным этапам приготовления, разбирать назначение ингредиентов и лучше понимать описанные процессы.',
      'Вы можете использовать AI-ассистента для уточнения терминологии, изучения технологических особенностей и рассмотрения альтернативных вариантов.',
      'Ответы AI-ассистента следует рассматривать как дополнительный информационный материал, а не как подтверждение безопасности рецептуры или замену профессиональных технологических рекомендаций.'
    ]
  },
  en: {
    shareLabel: 'Share link',
    copiedLabel: 'Link copied',
    backLabel: '← Interactive view',
    catalogLabel: 'Catalog',
    shareNotice: 'Standalone document snapshot — compiled for easy link sharing and AI assistant review.',
    authorLabel: 'Author',
    sourceRecipeLabel: 'Original recipe',
    platformLabel: 'Platform',
    publicationVersionLabel: 'Publication version',
    publicationDateLabel: 'Publication date',
    aiAccordionTitle: 'Additional Features: exploring the recipe with an AI assistant',
    aiAccordionBody: [
      'This publication contains an expanded description of the recipe, its ingredients, and the preparation processes involved.',
      'For a more detailed exploration of the material, you can copy the link to this page and share it with any AI assistant that supports working with web links. This will allow you to ask follow-up questions, receive explanations of individual preparation steps, explore the purpose of specific ingredients, and gain a better understanding of the processes described.',
      'You can use an AI assistant to clarify terminology, explore technological aspects, and consider alternative approaches.',
      'AI-generated responses should be treated as supplementary informational material, not as confirmation of recipe safety or a substitute for professional technological guidance.'
    ]
  }
};

const SHARE_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
const CHECK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;

function escapeAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getField(field, lang) {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.ru || field.en || '';
}

function formatDisplayDate(rawDate, lang) {
  if (!rawDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(rawDate).trim());
  if (!match) return String(rawDate);
  const [, year, month, day] = match;
  if (lang === 'en') return `${month}/${day}/${year}`;
  return `${day}.${month}.${year}`;
}

function normalizeVersion(rawVersion) {
  if (!rawVersion) return '';
  return String(rawVersion).trim().replace(/^v\.?\s*/i, '');
}

function renderAiAccordion(ui) {
  if (!ui.aiAccordionTitle || !Array.isArray(ui.aiAccordionBody)) return '';
  const paragraphs = ui.aiAccordionBody
    .map((text) => `    <p>${escapeHtml(text)}</p>`)
    .join('\n');

  return `<details class="ai-accordion">
  <summary class="ai-accordion-summary">
    <span class="ai-accordion-title">${escapeHtml(ui.aiAccordionTitle)}</span>
    <span class="ai-accordion-icon" aria-hidden="true">+</span>
  </summary>
  <div class="ai-accordion-body">
${paragraphs}
  </div>
</details>`;
}

function stripManualAiAccordion(html) {
  return html.replace(/<details\s+class=["']ai-accordion["'][\s\S]*?<\/details>\s*/gi, '');
}

function insertAiAccordionBeforeFirstHeading(html, accordionHtml) {
  if (!accordionHtml) return html;
  if (/<h2\b/i.test(html)) {
    return html.replace(/<h2\b/i, `${accordionHtml}\n\n<h2`);
  }
  return `${accordionHtml}\n\n${html}`;
}


function stripManualColophon(html) {
  return html.replace(/<div\s+class=["']doc-colophon["'][\s\S]*?<\/div>\s*$/i, '').trim();
}

function transformIngredientsHtml(html) {
  const h2Regex = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  let match, ingStart = -1, nextH2Start = html.length;
  while ((match = h2Regex.exec(html)) !== null) {
    const txt = match[1].replace(/<[^>]+>/g, '').toLowerCase();
    if (ingStart === -1) {
      if (/id=["']sec-ingredients["']/i.test(match[0]) || txt.includes('ингредиент') || txt.includes('ingredient')) {
        ingStart = match.index + match[0].length;
      }
    } else {
      nextH2Start = match.index;
      break;
    }
  }
  if (ingStart === -1) return html;

  const before = html.slice(0, ingStart);
  let section = html.slice(ingStart, nextH2Start);
  const after = html.slice(nextH2Start);

  section = section.replace(/<ul\b([^>]*)>([\s\S]*?)<\/ul>/gi, (_, attrs, ulInner) => {
    let newAttrs = /class=/i.test(attrs)
      ? attrs.replace(/class=["'][^"']*["']/i, 'class="ingredients-list"')
      : attrs + ' class="ingredients-list"';

    const items = ulInner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (__, liInner) => {
      const raw = liInner.trim();
      const m = raw.match(/^([\s\S]*?)\s+[—–-]\s+([\s\S]*)$/);
      let name = raw, amt = '', note = '';
      if (m) {
        name = m[1].trim();
        const rest = m[2].trim();
        const pm = rest.match(/^<span\s+class=["']param["']>([\s\S]*?)<\/span>\s*([\s\S]*)$/i);
        if (pm) {
          amt = pm[1].trim();
          note = pm[2].trim();
        } else {
          const pIdx = rest.indexOf('(');
          amt = pIdx > 0 ? rest.slice(0, pIdx).trim() : rest;
          note = pIdx > 0 ? rest.slice(pIdx).trim() : '';
        }
      }
      name = name.replace(/^<span\s+class=["']hl["']>([\s\S]*?)<\/span>$/i, '$1');
      amt = amt.replace(/<span\s+class=["']param["']>([\s\S]*?)<\/span>/gi, '$1');
      const noteSpan = note ? ' <span class="ing-note">' + note + '</span>' : '';
      const amtSpan = amt ? '<span class="ing-amount">' + amt + '</span>' : '';
      return '<li onclick="this.classList.toggle(\'checked\')"><span class="ing-main"><span class="ing-check" aria-hidden="true"></span><span class="ing-name-wrap"><span class="ing-name">' + name + '</span>' + noteSpan + '</span></span>' + amtSpan + '</li>';
    });
    return '<ul' + newAttrs + '>' + items + '</ul>';
  });

  return before + section + after;
}

function renderColophon(item, ui, lang) {
  const author = getField(item.author, lang);
  const sourceRecipe = getField(item.sourceRecipe, lang);
  const platform = getField(item.platform, lang);
  const version = normalizeVersion(item.version);
  const pubDate = formatDisplayDate(item.date, lang);

  const lines = [];
  if (author) {
    lines.push(`  <p><strong>${escapeHtml(ui.authorLabel)}:</strong> ${escapeHtml(author)}</p>`);
  }
  if (sourceRecipe) {
    lines.push(`  <p><strong>${escapeHtml(ui.sourceRecipeLabel)}:</strong> ${escapeHtml(sourceRecipe)}</p>`);
  }
  if (platform) {
    lines.push(`  <p><strong>${escapeHtml(ui.platformLabel)}:</strong> ${escapeHtml(platform)}</p>`);
  }
  if (version) {
    lines.push(`  <p><strong>${escapeHtml(ui.publicationVersionLabel)}:</strong> ${escapeHtml(version)}</p>`);
  }
  if (pubDate) {
    lines.push(`  <p><strong>${escapeHtml(ui.publicationDateLabel)}:</strong> ${escapeHtml(pubDate)}</p>`);
  }

  if (!lines.length) return '';

  return `\n<div class="doc-colophon">\n${lines.join('\n')}\n</div>`;
}

fs.mkdirSync(SHARE_DIR, { recursive: true });

for (const item of indexData) {
  for (const lang of ['ru', 'en']) {
    const ext = item.format === 'html' ? 'html' : 'md';
    const contentPath = path.join(BASE_DIR, `content/${lang}/${item.slug}.${ext}`);

    if (!fs.existsSync(contentPath)) continue;

    const ui = UI[lang];
    const rawBodyHtml = fs.readFileSync(contentPath, 'utf8').trimEnd();
    const cleanedBodyHtml = transformIngredientsHtml(stripManualAiAccordion(stripManualColophon(rawBodyHtml)));
    const bodyHtml = insertAiAccordionBeforeFirstHeading(cleanedBodyHtml, renderAiAccordion(ui));
    const colophonHtml = renderColophon(item, ui, lang);
    const title = getField(item.title, lang);
    const summary = getField(item.summary, lang);
    const tag = getField(item.tag, lang);
    const status = getField(item.status, lang);
    const date = item.date || '';
    const rawVersion = item.version || '';
    const normVersion = normalizeVersion(rawVersion);

    const fullHtml = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeAttr(title)} — Dmitry Lab</title>
  <meta name="description" content="${escapeAttr(summary)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Dmitry Lab">
  <meta property="og:title" content="${escapeAttr(title)} — Dmitry Lab">
  <meta property="og:description" content="${escapeAttr(summary)}">
  <link rel="stylesheet" href="../assets/css/style.css?v=3">
</head>
<body>
  <header class="share-header">
    <div class="share-header-inner">
      <div class="share-top-bar">
        <a href="../index.html?lang=${lang}" class="share-brand">
          DMITRY LAB <span style="color: #475569; font-weight: 400;">· Culinary</span>
        </a>
        <nav class="share-nav">
          <a href="../index.html?lang=${lang}" class="btn">${escapeHtml(ui.catalogLabel)}</a>
          <a href="../post.html?slug=${encodeURIComponent(item.slug)}&lang=${lang}" class="btn">${escapeHtml(ui.backLabel)}</a>
        </nav>
      </div>
      <div class="share-notice">${escapeHtml(ui.shareNotice)}</div>
    </div>
  </header>

  <main class="container" style="padding-top: 8px;">
    <header class="post-header">
      <div class="meta-row post-meta-bar">
        ${tag ? `<span class="tag">${escapeAttr(tag)}</span>` : ''}
        ${status ? `<span class="status">${escapeAttr(status)}</span>` : ''}
        <span class="mono">${escapeAttr(date)}${normVersion ? ` · v${escapeAttr(normVersion)}` : ''}</span>
      </div>
      <h1>${title}</h1>
    </header>

    <div class="article-terms-bar">
      <span class="article-terms-text">${lang === 'en' ? 'Materials are provided for informational purposes only. Review usage boundaries before applying any formula.' : 'Материалы носят информационно-ознакомительный характер. Перед применением рецептуры ознакомьтесь с ограничениями.'}</span>
      <a href="../terms.html?lang=${lang}" class="article-terms-btn">${lang === 'en' ? 'Terms of Use →' : 'Условия использования →'}</a>
    </div>

    <article class="post-body">
${bodyHtml}${colophonHtml}
    </article>
  </main>

  <footer style="border-top: 1px solid #E2E8F0; margin-top: 48px; padding: 20px 0; color: #475569; font-size: 13px;">
    <div class="container" style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
      <span><strong style="color: #0F766E;">DMITRY LAB</strong> — Craft. Construction. Result.</span>
      <span><a href="../terms.html?lang=${lang}" style="color: #0F766E; text-decoration: none; font-weight: 500;">${lang === 'en' ? 'Terms of Use' : 'Условия использования'}</a> · <span class="mono">${escapeAttr(rawVersion)} · ${escapeAttr(date)}</span></span>
    </div>
  </footer>

  <button type="button" id="floating-share-btn" class="floating-share-btn" onclick="copyCurrentUrl(this)">
    ${SHARE_ICON}
    <span>${escapeHtml(ui.shareLabel)}</span>
  </button>

  <script>
    function copyCurrentUrl(btn) {
      const url = window.location.href;
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
        navigator.share({ title: document.title, url }).catch(() => {});
        return;
      }
      navigator.clipboard.writeText(url).then(() => {
        btn.classList.add('copied');
        btn.innerHTML = '${CHECK_ICON}<span>${escapeHtml(ui.copiedLabel)}</span>';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = '${SHARE_ICON}<span>${escapeHtml(ui.shareLabel)}</span>';
        }, 2000);
      }).catch(() => {
        prompt('${escapeHtml(ui.shareLabel)}', url);
      });
    }
  </script>
</body>
</html>`;

    fs.writeFileSync(path.join(SHARE_DIR, `${item.slug}-${lang}.html`), fullHtml, 'utf8');
    console.log(`Собрано: share/${item.slug}-${lang}.html`);
  }
}