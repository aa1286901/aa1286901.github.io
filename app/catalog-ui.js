'use strict';

const glyphs = {
  moon: '<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  bookmark: '<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  cloud: '<path d="M7 17H6a4 4 0 0 1-.7-7.94 6.5 6.5 0 0 1 12.47 1.06A3.5 3.5 0 1 1 18.5 17H17m-5-5v9m-3-3 3 3 3-3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  wallet: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-6 5h2"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-3.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 12h8"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  bag: '<path d="M5 8h14l2 13H3l2-13Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  shield: '<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9z"/><path d="m9 12 2 2 4-4"/>',
  spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
};

const tabs = {
  overview: ['Обзор', 'home'],
  categories: ['Категории', 'grid'],
  search: ['Поиск', 'search'],
  profile: ['Профиль', 'user'],
};

const categories = {
  russian: ['Российские приложения', 'grid'],
  design: ['Графика и дизайн', 'grid'],
  health: ['Здоровье и фитнес', 'grid'],
  games: ['Игры', 'play'],
  music: ['Музыка', 'play'],
  lifestyle: ['Образ жизни', 'grid'],
  education: ['Образование', 'grid'],
  photo: ['Фото и видео', 'grid'],
  weather: ['Погода', 'grid'],
  development: ['Разработка', 'grid'],
  travel: ['Путешествия', 'grid'],
  reference: ['Справочники', 'grid'],
  business: ['Бизнес', 'grid'],
  books: ['Книги', 'grid'],
  navigation: ['Навигация', 'grid'],
  medicine: ['Медицина', 'grid'],
  sports: ['Спорт', 'play'],
  food: ['Еда и напитки', 'grid'],
  news: ['Новости', 'grid'],
  finance: ['Финансы', 'wallet', 'Finance'],
  ai: ['Нейросети', 'spark'],
  network: ['VPN и сеть', 'shield'],
  social: ['Общение', 'chat', 'Social Networking'],
  media: ['Видео и развлечения', 'play', 'Entertainment'],
  shopping: ['Покупки', 'bag', 'Shopping'],
  work: ['Продуктивность', 'grid', 'Productivity'],
  tools: ['Утилиты и сервисы', 'grid'],
};
const popularIds = ['6448311069', '417281773', '564177498'];

const view = document.getElementById('view');
const search = document.getElementById('search');
const searchPanel = document.getElementById('search-panel');
if (navigator.standalone === true) document.documentElement.classList.add('ios-standalone');
const detail = document.getElementById('detail');
const detailContent = document.getElementById('detail-content');
const nav = document.getElementById('tabs');
let apps = [];
let catalogStatus = 'loading';
let selectedApp;
let detailRequest;
const detailBatches = new Map();
const found = new Set();
const favorites = new Set(readPreference('ahmedov-favorites', []));
document.documentElement.dataset.theme = readPreference('theme', 'dark') === 'light' ? 'light' : 'dark';

function readPreference(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    if (value === null) return fallback;
    if (!Array.isArray(fallback)) return value;
    const list = JSON.parse(value);
    return Array.isArray(list) ? list : fallback;
  } catch {
    return fallback;
  }
}

function writePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Browsing still works without storage. */ }
}

function svg(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + glyphs[key] + '</svg>';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function safeIcon(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function appIcon(app, className = '') {
  const src = safeIcon(app.img);
  return '<span class="app-icon ' + className + '"><span aria-hidden="true">' +
    escapeHtml(app.title?.charAt(0) || 'A') + '</span>' +
    (src ? '<img src="' + escapeHtml(src) + '" alt="" loading="lazy" decoding="async">' : '') + '</span>';
}

function popularApps() {
  return popularIds.map(id => apps.find(app => app.id === id)).filter(Boolean);
}

function appRow(app, saved = false) {
  const title = escapeHtml(app.title);
  const action = saved
    ? '<button class="icon-button saved-button" type="button" data-favorite="' + app.id + '" aria-label="Удалить из избранного: ' + title + '">' + svg('bookmark') + '</button>'
    : '<span class="row-cloud" aria-hidden="true">' + svg(app.catalogOnly ? 'chevron' : 'cloud') + '</span>';
  return '<li class="app-row"><button class="app-link" type="button" data-app="' + app.id + '">' +
    appIcon(app) + '<span class="app-caption"><strong>' + title + '</strong><small>' +
    escapeHtml(app.artistName || categories[app.category][0]) + '</small></span>' +
    (saved ? '' : action) + '</button>' + (saved ? action : '') + '</li>';
}

function appList(list, saved = false) {
  return '<ul class="app-list">' + list.map(app => appRow(app, saved)).join('') + '</ul>';
}

function empty(title, description, action = '') {
  return '<div class="empty"><h2>' + title + '</h2><p>' + description + '</p>' + action + '</div>';
}

function overviewSection(title, route, list) {
  if (!list.length) return '';
  const pages = [];
  for (let start = 0; start < Math.min(list.length, 9); start += 3) {
    pages.push(appList(list.slice(start, start + 3)));
  }
  return '<section class="collection"><h2><a href="#' + route + '">' + title + svg('chevron') +
    '</a></h2><div class="shelf">' + pages.join('') + '</div></section>';
}

function feature(key, title, description, artwork) {
  return '<a class="feature ' + artwork + '" href="#category/' + key + '">' +
    '<span class="feature-caption"><strong>' + title + '</strong><small>' + description +
    '</small></span><span class="feature-open">' + svg('arrow') + '</span></a>';
}

function overview() {
  return '<h1>Обзор</h1><div class="features" aria-label="Подборки">' +
    feature('ai', 'Нейросети', 'Для текста, поиска и идей', 'night') +
    feature('network', 'VPN и сеть', 'Инструменты для подключения', 'ocean') + '</div>' +
    '<div class="collections">' + overviewSection('Популярное', 'popular', popularApps()) +
    ['ai', 'games', 'photo', 'network', 'work', 'finance', 'music', 'education', 'social', 'media', 'shopping', 'tools'].map(key =>
      overviewSection(categories[key][0], 'category/' + key, apps.filter(app => app.category === key))
    ).join('') + '</div>';
}

function inCategory(app, key) {
  return key === 'russian' ? Boolean(app.russian) : app.category === key;
}

function categoryList() {
  const directory = Object.entries(categories).sort((a, b) =>
    a[1][0].localeCompare(b[1][0], 'ru'));
  const rows = directory.map(([key, [title]]) => {
    if (key === 'russian') return '';
    const list = apps.filter(app => inCategory(app, key));
    if (!list.length) return '';
    return '<li><a href="#category/' + key + '">' + appIcon(list[0]) +
      '<strong>' + title + '</strong><small>' + list.length + '</small>' + svg('chevron') + '</a></li>';
  }).join('');
  const local = apps.filter(app => app.russian);
  const samples = ['СберБанк Онлайн', 'ВКонтакте', 'Госуслуги']
    .map(title => local.find(app => app.title === title)).filter(Boolean);
  return '<h1>Категории</h1><a class="directory-feature" href="#category/russian"><div>' +
    '<strong>Российские приложения</strong><small>В подборке · ' + local.length + '</small></div>' +
    '<span class="directory-stack" aria-hidden="true">' + samples.map(app => appIcon(app)).join('') +
    '</span>' + svg('chevron') + '</a><ul class="directory-list">' + rows + '</ul>';
}

function profile() {
  const dark = document.documentElement.dataset.theme !== 'light';
  const saved = apps.filter(app => favorites.has(app.id));
  const preview = saved.slice(0, 3).map(app => appIcon(app)).join('');
  return '<section class="account"><h1>Профиль</h1><header class="account-header">' +
    '<span class="account-avatar">' + svg('user') + '</span><div><h2>Гостевой профиль</h2>' +
    '<p>Избранное хранится в этом браузере.</p></div></header>' +
    '<a class="library-link" href="#favorites"><span class="setting-icon">' + svg('bookmark') +
    '</span><strong>Избранное</strong><span class="library-preview" aria-hidden="true">' + preview +
    '</span><span>' + saved.length + '</span>' + svg('chevron') + '</a>' +
    '<h2 class="group-title">Настройки</h2><div class="settings"><button type="button" data-theme-toggle role="switch" aria-checked="' +
    dark + '"><span class="setting-icon">' + svg('moon') + '</span><span>Тёмная тема</span><i class="switch"></i></button></div>' +
    '<h2 class="group-title">О магазине</h2><div class="settings"><a href="mailto:support@ahmedov.online">' +
    '<span class="setting-icon">' + svg('chat') + '</span><span>Поддержка</span>' + svg('chevron') +
    '</a><button type="button" data-about><span class="setting-icon">' + svg('info') +
    '</span><span>О приложении</span>' + svg('chevron') + '</button></div>' +
    (found.size ? '<p class="account-session">Доступны для установки в этой сессии: ' + found.size + '</p>' : '') + '</section>';
}

function route() {
  const hash = location.hash.slice(1);
  if (hash === 'category/russian/archive') return { page: 'category', tab: 'categories', key: 'russian', archive: true };
  const key = hash.startsWith('category/') ? hash.slice(9) : '';
  if (Object.hasOwn(categories, key)) return { page: 'category', tab: 'categories', key };
  if (hash === 'favorites') return { page: 'favorites', tab: 'profile' };
  if (hash === 'popular') return { page: hash, tab: 'overview' };
  const tab = Object.hasOwn(tabs, hash) ? hash : 'overview';
  return { page: tab, tab };
}

function render() {
  const { page, tab, key, archive } = route();
  searchPanel.hidden = page !== 'search';
  const query = page === 'search' ? search.value.trim().toLowerCase() : '';
  nav.querySelectorAll('a').forEach(link => {
    if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page === 'profile') {
    view.innerHTML = profile();
    return;
  }
  if (catalogStatus !== 'ready') {
    view.innerHTML = catalogStatus === 'error'
      ? '<h1>Каталог</h1>' + empty('Каталог не загрузился', 'Попробуйте ещё раз.', '<button type="button" class="primary" data-retry>Повторить</button>')
      : (page === 'search' ? '' : '<h1>' + tabs[tab][0] + '</h1>') + '<p class="muted" role="status">Загрузка каталога…</p>';
    return;
  }
  if (page === 'search') {
    const list = query ? apps.filter(app =>
      [app.title, app.artistName, app.id, categories[app.category][0], app.russian ? categories.russian[0] : ''].some(value =>
        String(value ?? '').toLowerCase().includes(query))) : popularApps();
    view.innerHTML = (query ? '' : '<h2 class="search-heading">Популярное</h2>') +
      (list.length ? appList(list) : empty('Ничего не найдено', 'Попробуйте другое название.'));
  } else if (page === 'overview') {
    view.innerHTML = overview();
  } else if (page === 'categories') {
    view.innerHTML = categoryList();
  } else if (page === 'category' || page === 'popular') {
    const list = key ? apps.filter(app => inCategory(app, key) && (!archive || app.russian?.archivedRemoval)) : popularApps();
    const filters = key === 'russian' ? '<div class="directory-filters">' +
      '<a href="#category/russian" aria-pressed="' + !archive + '">Все</a>' +
      '<a href="#category/russian/archive" aria-pressed="' + Boolean(archive) + '">Удалённые по данным архива</a></div>' : '';
    if (key === 'russian') list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
    view.innerHTML = '<a class="back-link" href="#' + tab + '">← ' + tabs[tab][0] +
      '</a><h1>' + (key ? categories[key][0] : 'Популярное') + '</h1>' + filters + appList(list);
  } else if (page === 'favorites') {
    const list = apps.filter(app => favorites.has(app.id));
    view.innerHTML = '<h1>Избранное</h1>' + (list.length ? appList(list, true) :
      empty('Сохранённых приложений пока нет', 'Откройте карточку приложения и нажмите на закладку.',
        '<a class="primary" href="#overview">В обзор</a>'));
  }
}

function favoriteButton(app) {
  const saved = favorites.has(app.id);
  return '<button class="icon-button favorite" type="button" data-favorite="' + app.id +
    '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Удалить из избранного' : 'В избранное') +
    '">' + svg('bookmark') + '</button>';
}

function similarApps(app) {
  const peers = apps.filter(item => item.category === app.category);
  const index = peers.findIndex(item => item.id === app.id);
  const next = peers.slice(index + 1).concat(peers.slice(0, index)).slice(0, 6);
  if (!next.length) return '';
  const pages = [];
  for (let i = 0; i < next.length; i += 2) pages.push(appList(next.slice(i, i + 2)));
  return '<section class="related"><h3>Похожие приложения</h3>' +
    '<div class="shelf" tabindex="0" role="region" aria-label="Похожие приложения">' +
    pages.join('') + '</div></section>';
}

function productCover(app, cover) {
  const icon = safeIcon(app.img);
  const banner = safeIcon(cover);
  return '<div class="product-cover" aria-hidden="true">' +
    (icon ? '<img class="cover-wash" src="' + escapeHtml(icon) + '" alt="">' : '') +
    appIcon(app, 'cover-mark') +
    (banner ? '<img class="cover-art" src="' + escapeHtml(banner) + '" alt="">' : '') + '</div>';
}

function screenshotGallery(app) {
  const images = (app.screenshots || []).map(safeIcon).filter(Boolean);
  if (!images.length) return '';
  return '<section class="product-previews"><h3>Скриншоты</h3>' +
    '<div class="preview-rail" tabindex="0" role="region" aria-label="Скриншоты приложения">' +
    images.map((url, index) => '<img src="' + escapeHtml(url) + '" loading="lazy" decoding="async" alt="Скриншот ' +
      (index + 1) + '">').join('') + '</div></section>';
}

function productDescription(text) {
  const split = text.length > 650 ? text.lastIndexOf(' ', 480) : -1;
  const description = split > 0
    ? '<p>' + escapeHtml(text.slice(0, split)) + '</p><details><summary>Читать далее</summary><p>' +
      escapeHtml(text.slice(split).trim()) + '</p></details>'
    : '<p>' + escapeHtml(text) + '</p>';
  return '<section class="product-description"><h3>Описание</h3>' + description + '</section>';
}

function showAppDetails(app, data, status, detailsStatus) {
  const info = data || {};
  const category = categories[app.category][0];
  const title = app.canonicalBrand ? app.title : (info.title || app.title);
  const icon = app.canonicalBrand ? app.img : (info.icon || app.img);
  const system = app.system || (info.platform && /^ios$/i.test(info.platform) ? 'iOS' : info.platform);
  const updated = app.updated
    ? new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(app.updated))
    : null;
  const facts = [
    ['Категория', category],
    ['Версия', info.version || app.version],
    ['Размер', info.fileSize || app.fileSize],
    ['Совместимость', system],
    ['Разработчик', app.artistName || info.developer],
    ['Обновлено', updated],
  ];
  const statusText = {
    catalog: 'Установочный файл пока не добавлен.',
    loading: 'Проверяем доступность установки…',
    unavailable: 'Установка сейчас недоступна.',
    error: 'Не удалось проверить доступность установки.',
  };
  let action = '<button class="download-cloud" disabled aria-label="Установка недоступна">' + svg('cloud') + '<span>Установить</span></button>';
  if (data) {
    const manifest = new URL(app.id + '/install.plist', 'https://ahmedov.online/app/');
    action = '<a class="download-cloud" aria-label="Установить приложение" href="itms-services://?action=download-manifest&amp;url=' +
      encodeURIComponent(manifest.href) + '">' + svg('cloud') + '<span>Установить</span></a>';
  } else if (status === 'error') {
    action = '<button class="download-cloud" aria-label="Повторить проверку установки" data-app="' + app.id + '">' + svg('cloud') + '<span>Повторить</span></button>';
  }
  detailContent.innerHTML = productCover(app, app.cover) + '<article class="product-body"><header class="product-header">' +
    appIcon({ title, img: icon }, 'product-icon') +
    '<div><h2 id="detail-title">' + escapeHtml(title) + '</h2><a class="product-genre" data-related href="#category/' +
    app.category + '">' + escapeHtml(category) + '</a></div></header>' +
    '<div class="product-actions">' + action + favoriteButton(app) + '</div>' +
    (statusText[status] ? '<p class="product-status" role="status">' + statusText[status] + '</p>' : '') +
    (app.installAlias ? '<p class="product-status">Сборка в App Store — ' + escapeHtml(app.installAlias) + '</p>' : '') +
    screenshotGallery(app) +
    (app.description ? productDescription(app.description) :
      detailsStatus === 'error'
        ? '<p class="product-status">Не удалось загрузить описание. <button type="button" data-app="' + app.id + '">Повторить</button></p>'
        : '<p class="product-status" role="status">Загрузка описания…</p>') +
    '<div class="product-facts-rail" tabindex="0" role="region" aria-label="Характеристики приложения">' +
    '<dl class="product-facts">' + facts.map(([label, value]) =>
      '<div><dt>' + label + '</dt><dd>' +
      (value ? escapeHtml(value) : '<span class="muted">Не указано</span>') + '</dd></div>').join('') +
    '</dl></div>' +
    similarApps(app) + '</article>';
}

async function fetchJSON(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(path, { signal: controller.signal });
    if (!response.ok) throw new Error('Request failed: ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function getProductDetails(app) {
  if (!detailBatches.has(app.details)) {
    const request = fetchJSON('product-details/' + app.details)
      .catch(error => {
        detailBatches.delete(app.details);
        throw error;
      });
    detailBatches.set(app.details, request);
  }
  const batch = await detailBatches.get(app.details);
  if (!batch[app.id]) throw new Error('Product details missing');
  return batch[app.id];
}

async function checkInstallation(id, signal) {
  try {
    const response = await fetch('api.php?id=' + encodeURIComponent(id), {
      signal,
    });
    if (response.status === 404) return { status: 'unavailable' };
    const result = await response.json();
    if (response.ok && result.success && result.data) return { status: 'ready', data: result.data };
  } catch {
    // Keep the product details usable if the installation check fails.
  }
  return { status: 'error' };
}

async function openApp(id) {
  const app = apps.find(item => item.id === id);
  if (!app) return;
  detailRequest?.abort();
  const request = new AbortController();
  detailRequest = request;
  selectedApp = app;
  let product = app;
  let detailsStatus = 'loading';
  let installation = { status: app.catalogOnly ? 'catalog' : 'loading' };
  const paint = () => {
    if (!request.signal.aborted) showAppDetails(product, installation.data, installation.status, detailsStatus);
  };

  paint();
  detail.scrollTop = 0;
  if (!detail.open) detail.showModal();

  const details = getProductDetails(app).then(data => {
    product = { ...app, ...data };
    detailsStatus = 'ready';
    paint();
  }).catch(() => {
    detailsStatus = 'error';
    paint();
  });

  if (!app.catalogOnly) {
    const result = await checkInstallation(id, request.signal);
    if (request.signal.aborted) return;
    installation = result;
    if (result.data) found.add(id);
    paint();
  }
  await details;
}

async function loadCatalog() {
  catalogStatus = 'loading';
  view.setAttribute('aria-busy', 'true');
  render();
  try {
    const products = await fetchJSON('catalog-index.json');
    if (!Array.isArray(products)) throw new Error('Invalid product catalog');
    apps = products;
    let favoritesChanged = false;
    for (const app of apps) {
      for (const formerId of app.formerIds || []) {
        if (favorites.delete(formerId)) {
          favorites.add(app.id);
          favoritesChanged = true;
        }
      }
    }
    if (favoritesChanged) writePreference('ahmedov-favorites', JSON.stringify([...favorites]));
    catalogStatus = 'ready';
  } catch {
    catalogStatus = 'error';
  }
  view.setAttribute('aria-busy', 'false');
  render();
}

nav.innerHTML = Object.entries(tabs).map(([key, [label, symbol]]) =>
  '<a href="#' + key + '">' + svg(symbol) + '<span>' + label + '</span></a>').join('');
document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = svg(node.dataset.icon); });
document.getElementById('close-detail').addEventListener('click', () => detail.close());
detail.addEventListener('close', () => { detailRequest?.abort(); selectedApp = undefined; detailContent.replaceChildren(); render(); });
detail.addEventListener('click', event => { if (event.target === detail) detail.close(); });
document.addEventListener('error', event => {
  if (event.target.matches?.('.app-icon img, .product-cover > img')) event.target.remove();
  if (event.target.matches?.('.preview-rail img')) {
    const rail = event.target.parentElement;
    event.target.remove();
    if (!rail.children.length) rail.closest('.product-previews').remove();
  }
}, true);

document.addEventListener('click', event => {
  const control = event.target.closest('a,button');
  if (!control) return;
  if (control.matches('a[href^="#"]')) {
    search.value = '';
    if (control.hash === (location.hash || '#overview')) {
      render();
      window.scrollTo(0, 0);
    }
  }
  if (control.hasAttribute('data-related')) detail.close();
  if (control.dataset.app) openApp(control.dataset.app);
  if (control.dataset.favorite) {
    const id = control.dataset.favorite;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    writePreference('ahmedov-favorites', JSON.stringify([...favorites]));
    if (detail.open && selectedApp) {
      const saved = favorites.has(id);
      control.setAttribute('aria-pressed', saved);
      control.setAttribute('aria-label', saved ? 'Удалить из избранного' : 'В избранное');
    } else {
      render();
    }
  }
  if (control.hasAttribute('data-theme-toggle')) {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    writePreference('theme', theme);
    control.setAttribute('aria-checked', theme === 'dark');
  }
  if (control.hasAttribute('data-about')) {
    detailContent.innerHTML = '<h2 id="detail-title">О приложении</h2><p class="muted">ahmedov.apps — каталог приложений для iPhone. Выбирайте приложения по категориям и сохраняйте их в избранное.</p>';
    detail.showModal();
  }
  if (control.hasAttribute('data-retry')) loadCatalog();
});

search.addEventListener('input', render);
window.addEventListener('hashchange', () => {
  search.value = '';
  render();
  window.scrollTo(0, 0);
});
loadCatalog();
