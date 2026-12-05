'use strict';

const glyphs = {
  moon: '<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  bookmark: '<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-4 4 3 3m-6 0 2 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  cloud: '<path d="M7 17H6a4 4 0 0 1-.7-7.94 6.5 6.5 0 0 1 12.47 1.06A3.5 3.5 0 1 1 18.5 17H17m-5-5v9m-3-3 3 3 3-3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  share: '<path d="M12 15V2m-4 4 4-4 4 4m1 3h2a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1h2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  wallet: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-6 5h2"/>',
  chart: '<path d="M4 4v16h16M8 15l4-4 3 2 5-6m-4 0h4v4"/>',
  car: '<path d="m5 11 1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11M5 17v2m14-2v2M7 14h1m8 0h1"/><rect x="3" y="10" width="18" height="7" rx="2"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12l7 2h4l7-2m-9 1v2"/>',
  gamepad: '<path d="M8 7h8a4 4 0 0 1 4 3l1 5a2.5 2.5 0 0 1-4 2.5L15 16H9l-2 1.5A2.5 2.5 0 0 1 3 15l1-5a4 4 0 0 1 4-3Z"/><path d="M8 10v4m-2-2h4m5-1h.01m2 2h.01"/>',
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
  banks: ['Банки', 'wallet'],
  finance: ['Финансы', 'chart'],
  transport: ['Транспорт', 'car'],
  services: ['Сервисы', 'bag'],
  business: ['Для бизнеса', 'briefcase'],
  media: ['Видео и музыка', 'play'],
  social: ['Соцсети', 'chat'],
  'ai-vpn': ['ИИ и VPN', 'spark'],
  games: ['Игры', 'gamepad'],
};
const titleCollator = new Intl.Collator('ru', { sensitivity: 'accent', numeric: true });
const vkMessengerId = '1441659687';
const vkInstallEndpoint = 'vk-install.php';
const installStages = {
  preparing: 'Сервер получает IPA и файлы подписи…',
  signing: 'FlareStore подписывает IPA…',
  packaging: 'Сервер проверяет IPA и создаёт манифест…',
};
const popularIds = [
  '6448311069', '6739530834', '417281773', '564177498', '6769745089', '6755181069',
  '6774584229', '6755773033', '6477489729', '1229016807', '6447614666', '511310430',
];
const overviewCollections = {
  everyday: {
    title: 'Город под рукой',
    apps: () => ['481627348', '1367959794', '1035253732', '771700826', '1497865709', '1195015982']
      .map(id => apps.find(app => app.id === id)).filter(Boolean),
  },
  recent: {
    title: 'Недавно в каталоге',
    apps: () => apps.slice(-18).reverse(),
  },
  money: {
    title: 'Банки и платежи',
    apps: () => apps.filter(app => app.category === 'banks' || app.category === 'finance'),
  },
};

const view = document.getElementById('view');
const overviewHTML = view.innerHTML;
const search = document.getElementById('search');
const searchPanel = document.getElementById('search-panel');
if (navigator.standalone === true) document.documentElement.classList.add('ios-standalone');
const detail = document.getElementById('detail');
const detailContent = document.getElementById('detail-content');
const detailScroll = detail.querySelector('.sheet-scroll');
const sheetFavorite = detail.querySelector('.sheet-favorite');
const sheetGrab = detail.querySelector('.sheet-grab');
const closeDetail = document.getElementById('close-detail');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sheetMotion;
const nav = document.getElementById('tabs');
let apps = [];
let catalogStatus = 'loading';
let selectedApp;
let refreshSavedView = false;
const favorites = new Set(readPreference('ahmedov-favorites', []));
let profileAccount;
let profileEnded = false;
let profileSession;
let planList;
let planRequest;
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const accountDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'Europe/Moscow' });
let vkInstallInProgress = false;
let vkSourceAvailable;
const screenshotIndex = fetch('screenshots.json', { cache: 'no-store' })
  .then(response => response.ok ? response.json() : {})
  .catch(() => ({}));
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

function safeExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function safeImage(value) {
  if (typeof value === 'string' && /^media\/catalog\/\d+\/[a-z\d-]+\.webp$/.test(value)) {
    return value;
  }
  return safeExternalUrl(value);
}

function appIcon(app, className = '') {
  const src = safeImage(app.img);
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
    : '<span class="row-cloud" aria-hidden="true">' + svg('chevron') + '</span>';
  return '<li class="app-row"><button class="app-link" type="button" data-app="' + app.id + '">' +
    appIcon(app) + '<span class="app-caption"><strong>' + title + '</strong><small>' +
    escapeHtml(app.artistName || categories[app.category][0]) + '</small></span>' +
    (saved ? '' : action) + '</button>' + (saved ? action : '') + '</li>';
}

function appList(list, saved = false) {
  return '<ul class="app-list">' + list.map(app => appRow(app, saved)).join('') + '</ul>';
}

function titleAlphabet(title) {
  const firstLetter = title.match(/\p{L}/u)?.[0] || '';
  if (/\p{Script=Latin}/u.test(firstLetter)) return 0;
  if (/\p{Script=Cyrillic}/u.test(firstLetter)) return 1;
  return 2;
}

function compareAppTitles(a, b) {
  return titleAlphabet(a.title) - titleAlphabet(b.title) || titleCollator.compare(a.title, b.title);
}

function empty(title, description, action = '') {
  return '<div class="empty"><h2>' + title + '</h2><p>' + description + '</p>' + action + '</div>';
}

function categoryList() {
  const tiles = Object.entries(categories).map(([key, [title, symbol]]) => {
    const count = apps.filter(app => app.category === key).length;
    return '<li><a class="category-tile" href="#category/' + key + '"><span class="category-icon">' + svg(symbol) +
      '</span><div><strong>' + title + '</strong><small>' + count + '</small></div></a></li>';
  }).join('');
  return '<h1>Категории</h1><a class="directory-feature" href="#catalog"><div>' +
    '<strong>Все приложения</strong><small>' + apps.length + '</small></div>' +
    svg('chevron') + '</a><ul class="category-grid" role="list">' + tiles + '</ul>';
}

function profile() {
  const dark = document.documentElement.dataset.theme !== 'light';
  const saved = apps.filter(app => favorites.has(app.id));
  const preview = saved.slice(0, 3).map(app => appIcon(app)).join('');
  const access = profileAccount
    ? '<section class="account-access"><span class="account-access-icon">' + svg('user') +
      '</span><h2>Личный кабинет</h2><p class="muted">' + escapeHtml(profileAccount.email) +
      '</p><dl class="account-entitlement"><div><dt>Тариф</dt><dd>' + escapeHtml(profileAccount.plan) +
      '</dd></div><div><dt>Доступ до</dt><dd>' + escapeHtml(accountDate.format(profileAccount.expires * 1000)) +
      '</dd></div><div><dt>Комплект подписи</dt><dd>' +
      (profileAccount.has_certificate ? 'Назначен' : 'Не назначен') +
      '</dd></div></dl><div class="account-access-links"><a href="#plans">Все тарифы</a>' +
      '<button type="button" data-account-logout>Выйти</button></div><p class="account-form-error" role="status"></p></section>'
    : '<section class="account-access"><span class="account-access-icon">' + svg('key') +
      '</span><h2>Вход по коду</h2><p class="muted">Введи код, который получил после оплаты.</p>' +
      '<form class="account-code-form" id="account-code-form"><label for="account-code">Код доступа</label>' +
      '<input id="account-code" name="code" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" ' +
      'autocorrect="off" spellcheck="false" pattern="[A-Z0-9]{4}(-[A-Z0-9]{4}){3}" ' +
      'aria-describedby="account-code-hint" placeholder="XXXX-XXXX-XXXX-XXXX" required>' +
      '<p id="account-code-hint" class="account-code-hint">16 символов · латинские буквы и цифры</p>' +
      '<button class="primary" type="submit" disabled>Войти в профиль' + svg('arrow') +
      '</button><p class="account-form-error" role="status">' +
      (profileEnded ? 'Сеанс завершён. Введи код доступа снова.' : '') + '</p></form>' +
      '<div class="account-access-links"><a href="mailto:support@ahmedov.online?subject=Восстановление%20кода">Не помню код</a>' +
      '<a href="#plans">Выбрать тариф</a></div></section>';
  return '<section class="account"><h1>Профиль</h1>' + access +
    '<a class="library-link" href="#favorites"><span class="setting-icon">' + svg('bookmark') +
    '</span><strong>Избранное</strong><span class="library-preview" aria-hidden="true">' + preview +
    '</span><span>' + saved.length + '</span>' + svg('chevron') + '</a>' +
    '<h2 class="group-title">Настройки</h2><div class="settings"><button type="button" data-theme-toggle role="switch" aria-checked="' +
    dark + '"><span class="setting-icon">' + svg('moon') + '</span><span>Тёмная тема</span><i class="switch"></i></button></div>' +
    '<h2 class="group-title">О магазине</h2><div class="settings"><a href="mailto:support@ahmedov.online">' +
    '<span class="setting-icon">' + svg('chat') + '</span><span>Поддержка</span>' + svg('chevron') +
    '</a><button type="button" data-about><span class="setting-icon">' + svg('info') +
    '</span><span>О приложении</span>' + svg('chevron') + '</button></div>' +
    '</section>';
}

async function accountRequest(action, input) {
  const options = input === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Account-Request': '1' },
    body: JSON.stringify(input),
  };
  const response = await fetch('account.php?action=' + action, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Личный кабинет временно недоступен.');
  return data;
}

function loadProfileSession() {
  if (profileSession) return;
  const previous = profileAccount;
  profileSession = accountRequest('session').then(data => {
    if (profileAccount !== previous) return;
    const ended = Boolean(data.ended);
    const changed = profileEnded !== ended || JSON.stringify(previous ?? null) !== JSON.stringify(data.account);
    profileEnded = ended;
    profileAccount = data.account;
    syncVkInstallButton();
    if (changed && route().page === 'profile' && !document.getElementById('account-code')?.value) render();
  }).catch(() => {}).finally(() => { profileSession = undefined; });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && (profileAccount || route().page === 'profile')) loadProfileSession();
});
window.setInterval(() => {
  if (!document.hidden && profileAccount) loadProfileSession();
}, 8000);

function planMailLink(plan) {
  const subject = encodeURIComponent('Доступ к ahmedov.apps');
  const body = encodeURIComponent('Здравствуйте! Хочу оформить доступ на «' + plan.title + '» за ' + rubles.format(plan.price) + '.');
  return 'mailto:support@ahmedov.online?subject=' + subject + '&body=' + body;
}

function renderPlans() {
  const list = planList;
  view.innerHTML = '<section class="account"><a class="back-link" href="#profile">← Профиль</a><h1>Тарифы</h1>' +
    '<p class="plan-intro muted">Выбери срок доступа. После подтверждения оплаты выдадим код для входа.</p>' +
    (!list ? '<p class="muted" role="status">Загружаем тарифы…</p>' : '<fieldset class="plan-grid"><legend>Срок доступа</legend>' +
      list.map((plan, index) => '<label class="plan-tile"><input type="radio" name="access-plan" value="' + escapeHtml(plan.id) + '"' +
        (index === 0 ? ' checked' : '') + '><span>' + escapeHtml(plan.title) + '</span><strong>' +
        escapeHtml(rubles.format(plan.price)) + '</strong><small>≈ ' +
        escapeHtml(rubles.format(Math.round(plan.price / plan.months))) + ' в месяц</small></label>').join('') +
      '</fieldset><p class="plan-note">Оплата вручную, без автосписаний.</p><a id="plan-contact" class="primary" href="' +
      escapeHtml(planMailLink(list[0])) + '">Написать для оплаты' + svg('arrow') + '</a>') +
    '</section>';
  if (planRequest) return;
  planRequest = fetch('plans.json', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw new Error('Plans unavailable');
    const { plans } = await response.json();
    if (!Array.isArray(plans) || !plans.length) throw new Error('Invalid plans');
    planList = plans;
    if (route().page === 'plans') renderPlans();
  }).catch(() => {
    planRequest = undefined;
    if (route().page === 'plans') view.querySelector('[role="status"]').textContent = 'Не удалось загрузить тарифы.';
  });
}

function route() {
  const hash = location.hash.slice(1);
  if (hash === 'archive' || hash === 'unavailable-ru') return { page: 'catalog', tab: 'categories' };
  if (hash === 'catalog') return { page: 'catalog', tab: 'categories' };
  const key = hash.startsWith('category/') ? hash.slice(9) : '';
  if (Object.hasOwn(categories, key)) return { page: 'category', tab: 'categories', key };
  if (hash === 'favorites') return { page: 'favorites', tab: 'profile' };
  if (hash === 'plans') return { page: 'plans', tab: 'profile' };
  if (hash === 'popular' || Object.hasOwn(overviewCollections, hash)) return { page: hash, tab: 'overview' };
  const tab = Object.hasOwn(tabs, hash) ? hash : 'overview';
  return { page: tab, tab };
}

function render() {
  const { page, tab, key } = route();
  searchPanel.hidden = page !== 'search';
  view.setAttribute('aria-busy', String(!['overview', 'profile', 'plans'].includes(page) && catalogStatus === 'loading'));
  const query = page === 'search' ? search.value.trim().toLowerCase() : '';
  nav.querySelectorAll('a').forEach(link => {
    if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page === 'profile') {
    view.innerHTML = profile();
    loadProfileSession();
    return;
  }
  if (page === 'plans') {
    renderPlans();
    return;
  }
  if (page === 'overview') {
    if (!view.querySelector('.overview')) view.innerHTML = overviewHTML;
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
      [app.title, app.artistName, app.id, categories[app.category][0]].some(value =>
        String(value ?? '').toLowerCase().includes(query))) : popularApps();
    view.innerHTML = (query ? '' : '<h2 class="search-heading">Популярное</h2>') +
      (list.length ? appList(list) : empty('Ничего не найдено', 'Попробуйте другое название.'));

  } else if (page === 'categories') {
    view.innerHTML = categoryList();
  } else if (page === 'category' || page === 'popular' || page === 'catalog' || Object.hasOwn(overviewCollections, page)) {
    const collection = overviewCollections[page];
    const list = collection ? collection.apps() : key ? apps.filter(app => app.category === key) : page === 'catalog' ? apps : popularApps();
    const displayed = key || page === 'catalog' ? [...list].sort(compareAppTitles) : list;
    const title = collection?.title || (key ? categories[key][0] : page === 'catalog' ? 'Все приложения' : 'Популярное');
    view.innerHTML = '<a class="back-link" href="#' + tab + '">← ' + tabs[tab][0] +
      '</a><h1>' + title + '</h1>' + appList(displayed);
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

function productCover(app) {
  const banner = safeImage(app.cover);
  return '<div class="product-cover" aria-hidden="true">' +
    (banner ? '<img class="product-cover-banner" src="' + escapeHtml(banner) + '" alt="">' : '') +
    '</div>';
}

function applyCoverColors(cover, icon) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(icon, 0, 0, 32, 32);
  const pixels = context.getImageData(0, 0, 32, 32).data;
  const swatches = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue;
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const chroma = Math.max(...rgb) - Math.min(...rgb);
    const key = rgb.map(value => value >> 5).join(',');
    const swatch = swatches.get(key) ?? { rgb, score: 0 };
    swatch.score += chroma >= 45 ? 5 : 0.15;
    swatches.set(key, swatch);
  }
  const ranked = [...swatches.values()].sort((a, b) => b.score - a.score);
  const vibrant = ranked.filter(({ rgb }) => Math.max(...rgb) - Math.min(...rgb) >= 45);
  const colors = [];
  for (const { rgb } of vibrant.length ? vibrant : ranked.slice(0, 1)) {
    if (colors.some(color => Math.max(...rgb.map((value, channel) => Math.abs(value - color[channel]))) < 86)) continue;
    colors.push(rgb);
    if (colors.length === 3) break;
  }
  colors.forEach((rgb, index) => cover.style.setProperty('--cover-color-' + (index + 1), 'rgb(' + rgb.join(' ') + ')'));
}

function screenshotPlaceholder() {
  return '<div class="preview-placeholder">' + svg('grid') + '<span>Скриншоты для iPhone пока не найдены</span></div>';
}

async function showScreenshots(section, id) {
  const index = await screenshotIndex;
  if (!section.isConnected) return;
  const paths = index?.[id];
  const images = Array.isArray(paths) ? paths.map(safeImage).filter(Boolean) : [];
  section.insertAdjacentHTML('beforeend', images.length ?
    '<div class="preview-rail" tabindex="0" role="region" aria-label="Скриншоты приложения">' +
    images.map((url, index) => '<img src="' + escapeHtml(url) + '" loading="lazy" decoding="async" alt="Скриншот ' +
      (index + 1) + '">').join('') + '</div>' : screenshotPlaceholder());
}

function showAppDetails(app) {
  const category = categories[app.category][0];
  const title = app.title;
  const facts = [
    ['Категория', category],
    ['Версия', app.version],
    ['Размер', app.fileSize ? '≈ ' + app.fileSize : ''],
    ['Совместимость', app.system],
    ['Разработчик', app.artistName],
  ];
  sheetFavorite.innerHTML = favoriteButton(app);
  detailContent.innerHTML = productCover(app) + '<article class="product-body"><header class="product-header">' +
    appIcon(app, 'product-icon') +
    '<div class="product-heading"><h2 id="detail-title">' + escapeHtml(title) + '</h2><a class="product-genre" data-related href="#category/' +
    app.category + '">' + escapeHtml(category) + '</a>' +
    '<div class="product-actions"><button class="download-cloud" type="button"' +
    (app.id === vkMessengerId ? ' disabled data-install-vk aria-label="Установить VK Мессенджер"' :
      ' disabled aria-label="Установка недоступна"') + '>' +
    svg('cloud') + '<span>Установить</span></button>' +
    '<button type="button" class="icon-button product-share" data-share-app aria-label="Поделиться" title="Поделиться">' +
    svg('share') + '</button></div></div></header>' +
    '<p class="product-status share-status" role="status"></p>' +
    (app.id === vkMessengerId ? '<p class="product-status" data-vk-install-status role="status"></p>' :
      '<p class="product-status">Установочный файл пока не добавлен.</p>') +
    '<div class="product-facts-rail" tabindex="0" role="region" aria-label="Характеристики приложения">' +
    '<dl class="product-facts">' + facts.map(([label, value]) =>
      '<div><dt>' + label + '</dt><dd>' +
      (value ? escapeHtml(value) : '<span class="muted">Не указано</span>') + '</dd></div>').join('') +
    '</dl></div><section class="product-previews"><h3>Скриншоты</h3></section>' +
    '<section class="product-description"><h3>Описание</h3><p>' + escapeHtml(app.description) + '</p></section>' +
    similarApps(app) + '</article>';
  showScreenshots(detailContent.querySelector('.product-previews'), app.id);
  if (app.id === vkMessengerId) {
    loadProfileSession();
    syncVkInstallButton();
    fetch(vkInstallEndpoint + '?action=availability', { cache: 'no-store' }).then(response => response.json())
      .then(data => { vkSourceAvailable = data.available === true; })
      .catch(() => { vkSourceAvailable = false; })
      .finally(syncVkInstallButton);
  }
  const cover = detailContent.querySelector('.product-cover');
  const icon = detailContent.querySelector('.product-icon img');
  if (icon) icon.decode().then(() => applyCoverColors(cover, icon)).catch(() => {
    // The default colors remain available if the icon cannot be read.
  });
}

function moveSheet(offset, duration) {
  const from = getComputedStyle(detail).transform;
  const to = 'translateY(' + offset + 'px)';
  sheetMotion?.cancel();
  detail.style.transform = to;
  if (reducedMotion.matches) return Promise.resolve();
  sheetMotion = detail.animate({ transform: [from, to] }, {
    duration, easing: 'cubic-bezier(.22,.74,.27,1)',
  });
  return sheetMotion.finished;
}

function showSheet() {
  if (!detail.open) {
    detail.showModal();
    detail.style.transform = 'translateY(' + detail.offsetHeight + 'px)';
  }
  detail.classList.remove('closing');
  moveSheet(0, 360).catch(() => {});
}

function dismissSheet() {
  if (!detail.open || detail.classList.contains('closing')) return;
  detail.classList.add('closing');
  moveSheet(detail.offsetHeight, 245).then(() => detail.close(), () => {});
}

function syncProductRoute() {
  const id = new URLSearchParams(location.search).get('app');
  if (!id) {
    dismissSheet();
    return;
  }
  if (catalogStatus === 'loading') return;
  if (selectedApp?.id === id && detail.open) {
    if (detail.classList.contains('closing')) showSheet();
    return;
  }
  if (catalogStatus === 'error') {
    sheetFavorite.replaceChildren();
    detailContent.innerHTML = '<h2 id="detail-title">Каталог не загрузился</h2>' +
      '<button type="button" class="primary" data-retry>Повторить</button>';
  } else {
    const app = apps.find(item => item.id === id);
    selectedApp = app || null;
    if (app) showAppDetails(app);
    else {
      sheetFavorite.replaceChildren();
      detailContent.innerHTML = '<h2 id="detail-title">Приложение не найдено</h2>';
    }
  }
  detailScroll.scrollTop = 0;
  if (!detail.open || detail.classList.contains('closing')) showSheet();
  else detailScroll.focus({ preventScroll: true });
}

function openApp(id) {
  const url = new URL(location.href);
  if (url.searchParams.get('app') === id) return;
  url.searchParams.set('app', id);
  history.pushState({ product: true }, '', url);
  syncProductRoute();
}

let installRetryTimer;

function renderInstallProgress(title, message, { pending = false } = {}) {
  const panel = document.getElementById('install-progress');
  const link = document.getElementById('install-progress-link');
  clearTimeout(installRetryTimer);
  panel.hidden = false;
  panel.classList.toggle('is-pending', pending);
  document.getElementById('install-progress-title').textContent = title;
  document.getElementById('install-progress-message').textContent = message;
  document.getElementById('install-progress-close').hidden = pending;
  link.hidden = true;
  link.removeAttribute('href');
}

function launchInstallation(url) {
  renderInstallProgress('Запускаем установку', 'Подтвердите установку VK Мессенджера в окне iOS.');
  const link = document.getElementById('install-progress-link');
  link.href = url;
  link.click();
  // Safari may block opening the system prompt after an asynchronous request.
  installRetryTimer = setTimeout(() => { link.hidden = false; }, 3000);
}

function syncVkInstallButton() {
  const button = detailContent.querySelector('[data-install-vk]');
  if (!button) return;
  button.disabled = !(profileAccount?.has_certificate && vkSourceAvailable);
  const status = detailContent.querySelector('[data-vk-install-status]');
  status.hidden = !button.disabled;
  status.textContent = !profileAccount ? 'Войди через вкладку «Профиль», чтобы установить приложение.' :
    !profileAccount.has_certificate ? 'Владелец ещё не назначил комплект подписи.' :
      vkSourceAvailable === false ? 'Установочный файл в Google Drive пока не подключён.' : 'Проверяем доступ к установке…';
}

async function prepareVkInstallation() {
  if (!profileAccount?.has_certificate || !vkSourceAvailable) return;
  closeProduct();
  if (vkInstallInProgress) return;
  vkInstallInProgress = true;
  const job = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const heading = 'Готовим установку VK Мессенджера';
  const controller = new AbortController();
  const deadline = Date.now() + 360000;
  let result;
  let lastStage = 'preparing';
  renderInstallProgress(heading, installStages.preparing, { pending: true });
  fetch(vkInstallEndpoint + '?action=start&job=' + job, {
    method: 'POST', headers: { 'X-Install-Flow': '1' }, signal: controller.signal,
  }).then(response => response.json()).then(reply => { result = reply; }).catch(() => {});

  try {
    while (!result && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 1600));
      if (result) break;
      const poll = new AbortController();
      const timer = setTimeout(() => poll.abort(), 6000);
      const status = await fetch(vkInstallEndpoint + '?action=status&job=' + job, {
        cache: 'no-store', signal: poll.signal,
      }).then(response => response.ok ? response.json() : null).catch(() => null)
        .finally(() => clearTimeout(timer));
      if (status?.stage === 'ready' || status?.stage === 'error') {
        result = status;
      } else if (status && installStages[status.stage] && status.stage !== lastStage) {
        lastStage = status.stage;
        renderInstallProgress(heading, installStages[lastStage], { pending: true });
      }
    }
    const url = result?.install_url;
    const prefix = 'itms-services://?action=download-manifest&url=';
    if (result?.stage !== 'ready' || typeof url !== 'string' || !url.startsWith(prefix) ||
        !/^https:\/\/ahmedov\.online\/app\/vk-install\.php\?action=manifest&job=[a-f0-9]{32}&token=[a-f0-9]{64}$/.test(decodeURIComponent(url.slice(prefix.length)))) {
      throw new Error(result?.error || 'Хостинг не закончил подготовку. Повторите попытку.');
    }
    launchInstallation(url);
  } catch (error) {
    renderInstallProgress('Установка не готова', error.message);
  } finally {
    controller.abort();
    vkInstallInProgress = false;
  }
}

async function shareApp(app, status) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('app', app.id);
  url.hash = 'catalog';
  status.textContent = '';

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: app.title, url: url.href });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }

  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = 'Ссылка скопирована';
  } catch {
    window.prompt('Скопируйте ссылку на приложение', url.href);
  }
}

function closeProduct() {
  const url = new URL(location.href);
  if (!url.searchParams.has('app')) {
    dismissSheet();
    return;
  }
  if (history.state?.product) {
    history.back();
    return;
  }
  url.searchParams.delete('app');
  history.replaceState(null, '', url);
  dismissSheet();
}

async function loadCatalog() {
  catalogStatus = 'loading';
  render();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch('products.json', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error('Catalog unavailable');
    const products = await response.json();
    if (!Array.isArray(products)) throw new Error('Invalid product catalog');
    apps = products;
    catalogStatus = 'ready';
  } catch {
    catalogStatus = 'error';
  } finally {
    clearTimeout(timer);
  }
  render();
  syncProductRoute();
}

nav.innerHTML = Object.entries(tabs).map(([key, [label, symbol]]) =>
  '<a href="#' + key + '">' + svg(symbol) + '<span>' + label + '</span></a>').join('');
document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = svg(node.dataset.icon); });
closeDetail.addEventListener('click', closeProduct);
detail.addEventListener('cancel', event => { event.preventDefault(); closeProduct(); });
detail.addEventListener('close', () => {
  if (detail.open) return;
  selectedApp = undefined;
  detail.style.transform = '';
  detail.classList.remove('closing');
  sheetFavorite.replaceChildren();
  detailContent.replaceChildren();
  if (refreshSavedView && ['profile', 'favorites'].includes(route().page)) render();
  refreshSavedView = false;
});
detail.addEventListener('click', event => { if (event.target === detail) closeProduct(); });

let sheetDrag;
sheetGrab.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || detail.classList.contains('closing')) return;
  sheetGrab.setPointerCapture(event.pointerId);
  const transform = getComputedStyle(detail).transform;
  const offset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
  sheetMotion?.cancel();
  detail.style.transform = 'translateY(' + offset + 'px)';
  sheetDrag = { id: event.pointerId, startY: event.clientY, offset, y: event.clientY, time: event.timeStamp, velocity: 0 };
});
sheetGrab.addEventListener('pointermove', event => {
  if (sheetDrag?.id !== event.pointerId) return;
  sheetDrag.velocity = (event.clientY - sheetDrag.y) / Math.max(1, event.timeStamp - sheetDrag.time);
  sheetDrag.y = event.clientY;
  sheetDrag.time = event.timeStamp;
  const offset = Math.max(0, sheetDrag.offset + event.clientY - sheetDrag.startY);
  if (!reducedMotion.matches) detail.style.transform = 'translateY(' + offset + 'px)';
});
function finishSheetDrag(event) {
  if (sheetDrag?.id !== event.pointerId) return;
  const distance = event.clientY - sheetDrag.startY;
  const velocity = event.timeStamp - sheetDrag.time < 90 ? sheetDrag.velocity : 0;
  sheetDrag = null;
  if (event.type === 'pointerup' && distance > 25 && distance + Math.max(0, velocity) * 120 > 100) closeProduct();
  else moveSheet(0, 260).catch(() => {});
}
sheetGrab.addEventListener('pointerup', finishSheetDrag);
sheetGrab.addEventListener('pointercancel', finishSheetDrag);
sheetGrab.addEventListener('lostpointercapture', finishSheetDrag);

if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) {
  let start;
  detail.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    start = event.touches.length === 1 && touch.clientX <= 22 ? touch : null;
  }, { passive: true });
  detail.addEventListener('touchcancel', () => { start = null; });
  detail.addEventListener('touchend', event => {
    const end = event.changedTouches[0];
    if (start && end.clientX - start.clientX > 75 && Math.abs(end.clientY - start.clientY) < 45) closeProduct();
    start = null;
  }, { passive: true });
}
document.addEventListener('error', event => {
  if (event.target.matches?.('.app-icon img, .product-cover > img')) event.target.remove();
  if (event.target.matches?.('.preview-rail img')) {
    const rail = event.target.parentElement;
    event.target.remove();
    if (!rail.children.length) rail.outerHTML = screenshotPlaceholder();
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
  if (control.hasAttribute('data-related')) {
    event.preventDefault();
    const url = new URL(control.href);
    url.searchParams.delete('app');
    history.replaceState(null, '', url);
    dismissSheet();
    render();
    window.scrollTo(0, 0);
  }
  if (control.dataset.app) openApp(control.dataset.app);
  if (control.hasAttribute('data-install-vk')) prepareVkInstallation();
  if (control.hasAttribute('data-share-app') && selectedApp) {
    shareApp(selectedApp, detailContent.querySelector('.share-status'));
  }
  if (control.dataset.favorite) {
    const id = control.dataset.favorite;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    writePreference('ahmedov-favorites', JSON.stringify([...favorites]));
    if (detail.open && selectedApp) {
      refreshSavedView = true;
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
  if (control.hasAttribute('data-account-logout')) {
    const errorLabel = view.querySelector('.account-form-error');
    control.disabled = true;
    accountRequest('logout', {}).then(() => {
      profileAccount = null;
      syncVkInstallButton();
      profileEnded = false;
      if (route().page === 'profile') render();
    }).catch(error => {
      errorLabel.textContent = error.message;
      control.disabled = false;
    });
  }
  if (control.hasAttribute('data-about')) {
    detailContent.innerHTML = '<h2 id="detail-title">О приложении</h2><p class="muted">ahmedov.apps — каталог приложений для iPhone. Выбирайте приложения по категориям и сохраняйте их в избранное.</p>';
    detailScroll.scrollTop = 0;
    showSheet();
  }
  if (control.hasAttribute('data-retry')) loadCatalog();
});

view.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id !== 'account-code-form') return;
  event.preventDefault();
  const button = form.querySelector('button');
  const input = form.elements.code;
  const errorLabel = form.querySelector('.account-form-error');
  if (button.disabled || !input.checkValidity()) return;
  button.disabled = true;
  input.readOnly = true;
  errorLabel.textContent = '';
  try {
    const { account } = await accountRequest('login', { code: input.value });
    profileAccount = account;
    syncVkInstallButton();
    profileEnded = false;
    if (route().page === 'profile') render();
  } catch (error) {
    errorLabel.textContent = error.message;
    input.readOnly = false;
    button.disabled = false;
  }
});

function formatAccountCode(input) {
  const value = input.value;
  const cursor = input.selectionStart ?? value.length;
  const characters = value.replace(/[^A-Za-z0-9]/g, '').slice(0, 16).toUpperCase();
  const formatted = (characters.match(/.{1,4}/g) || []).join('-');
  if (value !== formatted) {
    const position = Math.min(value.slice(0, cursor).replace(/[^A-Za-z0-9]/g, '').length, characters.length);
    const caret = position + Math.floor(Math.max(0, position - 1) / 4);
    input.value = formatted;
    input.setSelectionRange(caret, caret);
  }
  input.form.querySelector('button').disabled = characters.length !== 16;
  input.form.querySelector('.account-form-error').textContent = '';
}

view.addEventListener('input', event => {
  if (event.target.id === 'account-code' && !event.isComposing) formatAccountCode(event.target);
});
view.addEventListener('compositionend', event => {
  if (event.target.id === 'account-code') formatAccountCode(event.target);
});
view.addEventListener('beforeinput', event => {
  const input = event.target;
  if (input.id !== 'account-code' || !event.cancelable || input.selectionStart !== input.selectionEnd) return;
  const caret = input.selectionStart;
  const backward = event.inputType === 'deleteContentBackward' && input.value[caret - 1] === '-';
  const forward = event.inputType === 'deleteContentForward' && input.value[caret] === '-';
  if (!backward && !forward) return;
  event.preventDefault();
  const position = backward ? caret - 2 : caret + 1;
  input.setRangeText('', position, position + 1, 'end');
  formatAccountCode(input);
});
view.addEventListener('change', event => {
  if (event.target.name !== 'access-plan') return;
  const plan = planList.find(item => item.id === event.target.value);
  if (plan) document.getElementById('plan-contact').href = planMailLink(plan);
});

search.addEventListener('input', render);
document.getElementById('install-progress-close').addEventListener('click', () => {
  document.getElementById('install-progress').hidden = true;
});
window.addEventListener('popstate', syncProductRoute);
window.addEventListener('hashchange', () => {
  search.value = '';
  render();
  window.scrollTo(0, 0);
  if (!reducedMotion.matches) {
    view.firstElementChild?.animate([
      { opacity: .6, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 230, easing: 'ease-out' });
  }
});
loadCatalog();
