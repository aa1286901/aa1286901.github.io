// ========== State ==========
let appsData = [];
let foundCount = 0;
let activeCategory = 'Все';
let categoriesList = [];

// ========== Default icon ==========
const defaultIcon = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%236366f1'/%3E%3Ctext x='50' y='68' font-family='Arial' font-size='48' fill='white' text-anchor='middle'%3E%3F%3C/text%3E%3C/svg%3E`;

// ========== Decode HTML entities ==========
function decodeEntities(str) {
  if (!str) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

// ========== Screen Navigation ==========
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(`screen-${name}`);
  if (screen) screen.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });

  // Update tab bar based on data-tab attribute
  const tab = screen ? screen.getAttribute('data-tab') : null;
  if (tab) {
    document.querySelectorAll('.tabbar-item').forEach(t => {
      t.classList.toggle('active', t.getAttribute('data-tab') === tab);
    });
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

function showAbout() {
  document.getElementById('modal-about').classList.add('active');
}

function showSupport() {
  document.getElementById('modal-support').classList.add('active');
}

// ========== Tab Bar ==========
function switchTab(tabName) {
  // Only switch to home or profile tabs
  if (tabName === 'home' || tabName === 'profile') {
    showScreen(tabName);
  }
}

// ========== Theme ==========
function toggleTheme() {
  const html = document.documentElement;
  const current = html.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  html.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);

  const toggle = document.getElementById('theme-toggle');
  toggle.classList.toggle('active', next === 'dark');
}

// ========== Loading ==========
function showLoading(show) {
  document.getElementById('loading-overlay').classList.toggle('active', show);
}

// ========== Categories ==========
function buildCategories() {
  const genres = new Set();
  appsData.forEach(app => {
    const g = app.genre || app.category;
    if (g) genres.add(g);
  });
  categoriesList = ['Все', ...Array.from(genres).sort((a, b) => a.localeCompare(b, 'ru'))];
}

function renderCategories() {
  const track = document.getElementById('categories-track');
  track.innerHTML = categoriesList.map((cat, i) => {
    const count = cat === 'Все'
      ? appsData.length
      : appsData.filter(a => (a.genre || a.category) === cat).length;
    return `<button class="category-chip ${cat === activeCategory ? 'active' : ''}" data-cat-idx="${i}">${cat}<span class="chip-count">${count}</span></button>`;
  }).join('');

  track.querySelectorAll('.category-chip').forEach(chip => {
    chip.addEventListener('click', function() {
      const idx = parseInt(this.getAttribute('data-cat-idx'));
      selectCategory(categoriesList[idx]);
    });
  });
}

function selectCategory(cat) {
  activeCategory = cat;
  renderCategories();
  const active = document.querySelector('.category-chip.active');
  if (active) active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  applyFilters();
}

// ========== Filtering ==========
function applyFilters() {
  const searchInput = document.getElementById('search-input');
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  let filtered = appsData;

  if (activeCategory !== 'Все') {
    filtered = filtered.filter(a => (a.genre || a.category) === activeCategory);
  }

  if (query) {
    filtered = filtered.filter(app =>
      (app.title && app.title.toLowerCase().includes(query)) ||
      (app.appstoreId && app.appstoreId.includes(query)) ||
      (app.Id && app.Id.toLowerCase().includes(query)) ||
      (app.artistName && app.artistName.toLowerCase().includes(query)) ||
      (app.genre && app.genre.toLowerCase().includes(query))
    );
  }

  renderApps(filtered);
}

// ========== Render Home List ==========
function renderApps(list) {
  const container = document.getElementById('apps-list');

  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        </div>
        <h3>Ничего не найдено</h3>
        <p>Попробуйте изменить запрос или категорию</p>
      </div>`;
    return;
  }

  const indices = list.map(item => appsData.indexOf(item));

  container.innerHTML = list.map((app, i) => {
    const idx = indices[i];
    const icon = app.img || defaultIcon;
    const name = app.title || '';
    const artist = app.artistName || '';
    const genre = app.genre || app.category || '';
    const subText = artist || genre;
    return `
      <div class="app-list-item" onclick="openApp(${idx})">
        <div class="app-list-icon">
          <img src="${icon}" alt="${name}" onerror="this.src='${defaultIcon}'" />
        </div>
        <div class="app-list-info">
          <div class="app-list-name">${name}</div>
          <div class="app-list-category">${subText}</div>
        </div>
        <div class="app-list-arrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </div>
      </div>`;
  }).join('');
}

// ========== Open App — Check via Apple API ==========
async function openApp(idx) {
  const app = appsData[idx];
  if (!app) return;

  const id = app.appstoreId || '';
  if (!id) {
    showNotFound(app.title || 'Приложение');
    return;
  }

  // Show loading indicator
  showLoading(true);

  try {
    const response = await fetch(`api.php?id=${id}`);
    const result = await response.json();

    showLoading(false);

    if (result.success && result.data) {
      // Found in purchase history!
      foundCount++;
      document.getElementById('stat-count').textContent = foundCount;
      showFoundFromApple(result.data, id);
    } else {
      // Not found in purchase history
      showNotFound(app.title || 'Приложение');
    }
  } catch (err) {
    showLoading(false);
    console.error('API error:', err);
    showNotFound(app.title || 'Приложение');
  }
}

// ========== Show Found (data from Apple API) ==========
function showFoundFromApple(data, id) {
  const hero = document.getElementById('found-hero');
  const details = document.getElementById('found-details');
  const actions = document.getElementById('found-actions');

  const icon = data.icon || defaultIcon;
  const name = data.title || '';

  hero.innerHTML = `
    <div class="app-hero-icon">
      <img src="${icon}" alt="${name}" onerror="this.src='${defaultIcon}'" />
    </div>
    <div class="app-hero-name">${name}</div>
    <div class="app-hero-status">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"/>
      </svg>
      Доступно для восстановления
    </div>`;

  const fields = [
    { label: 'Версия', value: data.version },
    { label: 'Build', value: data.build },
    { label: 'Разработчик', value: data.developer },
    { label: 'Категория', value: data.category },
    { label: 'Возраст', value: data.ageRating },
    { label: 'Bundle ID', value: data.bundleId },
    { label: 'Дата выхода', value: data.releaseDate },
    { label: 'Платформа', value: data.platform },
    { label: 'Тип продукта', value: data.productType },
    { label: 'Расширение', value: data.fileExtension },
    { label: 'Размер', value: data.fileSize },
    { label: 'Последняя проверка', value: data.checkedAt },
  ].filter(f => f.value);

  let cards = '';
  for (let i = 0; i < fields.length; i += 2) {
    const f1 = fields[i];
    const f2 = fields[i + 1];
    const isLastOdd = !f2 && i === fields.length - 1;
    cards += `<div class="detail-group">`;
    cards += `<div class="detail-card${isLastOdd ? ' detail-full' : ''}"><div class="detail-label">${f1.label}</div><div class="detail-value">${f1.value}</div></div>`;
    if (f2) cards += `<div class="detail-card"><div class="detail-label">${f2.label}</div><div class="detail-value">${f2.value}</div></div>`;
    cards += `</div>`;
  }

  details.innerHTML = cards;

  actions.innerHTML = `
    <button class="restore-btn" onclick="restoreApp('${id}')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      Восстановить приложение
    </button>`;

  showScreen('found');
}

// ========== Show Not Found ==========
function showNotFound(name) {
  const content = document.getElementById('notfound-content');

  content.innerHTML = `
    <div class="notfound-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
      </svg>
    </div>
    <div class="notfound-title">Приложение не найдено</div>
    <p class="notfound-text">Это приложение ранее не устанавливалось на данный Apple ID. Восстановить его невозможно.</p>
    <div class="notfound-card glass">
      <div class="notfound-card-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        Что можно сделать?
      </div>
      <p class="notfound-card-text">Попробуйте другой Apple ID, на котором это приложение было установлено ранее.</p>
    </div>`;

  showScreen('notfound');
}

// ========== Restore App ==========
function restoreApp(id) {
  window.location.href = `itms-services://?action=download-manifest&url=https://ahmedov.online/app/${id}/install.plist`;
}

// ========== Init ==========
document.addEventListener('DOMContentLoaded', () => {
  // Search
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => applyFilters());
  }

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  });

  // Init theme
  const saved = localStorage.getItem('theme');
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved);
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  const toggle = document.getElementById('theme-toggle');
  const current = document.documentElement.getAttribute('data-theme');
  if (current === 'dark') toggle.classList.add('active');

  // Load apps from apps1.json
  fetch('apps2.json?v=2')
    .then(r => r.json())
    .then(data => {
      appsData = (data.apps || []).map(app => {
        const decoded = { ...app };
        if (decoded.genre) decoded.genre = decodeEntities(decoded.genre);
        if (decoded.artistName) decoded.artistName = decodeEntities(decoded.artistName);
        if (decoded.title) decoded.title = decodeEntities(decoded.title);
        return decoded;
      });
      buildCategories();
      renderCategories();
      renderApps(appsData);
    })
    .catch(err => {
      console.error('Load error:', err);
      renderApps([]);
    });
});

