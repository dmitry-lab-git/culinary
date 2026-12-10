import json
import re
from pathlib import Path

ROOT = Path(".")
INDEX_PATH = ROOT / "content" / "index.json"
EXCLUDED_FILES = {"terms.html"}

errors = []
warnings = []

def err(msg):
    errors.append(f"[ERROR] {msg}")

def warn(msg):
    warnings.append(f"[WARN]  {msg}")

if not INDEX_PATH.exists():
    err("Не найден content/index.json")
    raise SystemExit(1)

try:
    items = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
except Exception as e:
    err(f"Ошибка синтаксиса JSON в content/index.json: {e}")
    raise SystemExit(1)

slugs = []
for idx, item in enumerate(items):
    slug = item.get("slug")
    if not slug:
        err(f"Запись #{idx} в index.json не имеет slug")
        continue
    if slug in slugs:
        err(f"Дубликат slug в index.json: '{slug}'")
    slugs.append(slug)

    for field in ("title", "summary", "tag", "status", "author"):
        val = item.get(field, {})
        if not isinstance(val, dict) or not val.get("ru") or not val.get("en"):
            err(f"'{slug}': отсутствует ru или en в поле '{field}'")

    if not item.get("version") or not item.get("date"):
        err(f"'{slug}': отсутствует version или date")

valid_slugs = set(slugs)

# Проверка наличия файлов в content/ и share/
for lang in ("ru", "en"):
    lang_dir = ROOT / "content" / lang
    disk_files = {f.name for f in lang_dir.glob("*.html")} - EXCLUDED_FILES
    expected_files = {f"{s}.html" for s in valid_slugs}

    for missing in sorted(expected_files - disk_files):
        err(f"content/{lang}/{missing} указан в index.json, но файл отсутствует")
    for orphan in sorted(disk_files - expected_files):
        warn(f"content/{lang}/{orphan} есть в папке, но отсутствует в index.json")

    share_dir = ROOT / "share"
    if share_dir.exists():
        for s in sorted(valid_slugs):
            if not (share_dir / f"{s}-{lang}.html").exists():
                warn(f"share/{s}-{lang}.html отсутствует (запустите node build-share.mjs)")

# Проверка содержимого
for item in items:
    slug = item.get("slug")
    if not slug:
        continue
    expected_date = item.get("date", "")
    expected_ver = item.get("version", "")
    is_ingredient = slug.startswith("ingredient-")

    required_markers = ['id="sec-editorial"', 'class="doc-colophon"']
    if not is_ingredient:
        required_markers.extend(['id="sec-intro"', 'id="sec-process"'])
        if item.get("tag", {}).get("en") == "Recipe":
            required_markers.append('id="sec-ingredients"')

    for lang in ("ru", "en"):
        fpath = ROOT / "content" / lang / f"{slug}.html"
        if not fpath.exists():
            continue
        html = fpath.read_text(encoding="utf-8")

        for marker in required_markers:
            if marker not in html:
                warn(f"'{slug}' ({lang}): отсутствует блок {marker}")

        if expected_ver and expected_ver not in html:
            warn(f"'{slug}' ({lang}): версия '{expected_ver}' из index.json не найдена в .doc-colophon")
        if expected_date and expected_date not in html:
            warn(f"'{slug}' ({lang}): дата '{expected_date}' из index.json не найдена в .doc-colophon")

        if "LLM" not in html:
            warn(f"'{slug}' ({lang}): не найдено упоминание LLM в редакционных сведениях")

        if html.count("<ul") != html.count("</ul>"):
            err(f"'{slug}' ({lang}): несоответствие открывающих и закрывающих тегов <ul>")
        if html.count("<li") != html.count("</li>"):
            err(f"'{slug}' ({lang}): несоответствие открывающих и закрывающих тегов <li>")

        for target_slug in re.findall(r'post\.html\?slug=([a-zA-Z0-9_-]+)', html):
            if target_slug not in valid_slugs:
                err(f"'{slug}' ({lang}): битая ссылка на несуществующий slug '{target_slug}'")

        for img_src in re.findall(r'<img[^>]+src="([^"]+)"', html):
            if not img_src.startswith(("http://", "https://", "data:")):
                if not (ROOT / img_src).exists():
                    err(f"'{slug}' ({lang}): не найден файл изображения '{img_src}'")
                elif not img_src.startswith(f"assets/images/{slug}/"):
                    warn(f"'{slug}' ({lang}): изображение '{img_src}' не в папке assets/images/{slug}/")

        if lang == "en" and re.search(r'[а-яА-ЯёЁ]', html):
            warn(f"'{slug}' (en): обнаружены кириллические символы в английском тексте")

print(f"Проверено статей: {len(valid_slugs)}")
for w in warnings:
    print(w)
for e in errors:
    print(e)

if errors:
    print(f"\nПроверка провалена: ошибок — {len(errors)}, предупреждений — {len(warnings)}.")
    raise SystemExit(1)
else:
    print(f"\nOK: критических ошибок нет (предупреждений — {len(warnings)}).")
