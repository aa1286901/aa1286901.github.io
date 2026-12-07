'use strict';

const get = id => document.getElementById(id);
const message = get('owner-message');
const editor = get('owner-editor');
const editForm = get('owner-edit-form');
const editMessage = get('owner-edit-message');
const issueMessage = get('issue-message');
const listMessage = get('owner-list-message');
const securityMessage = get('owner-security-message');
const clientCodeMessage = get('client-code-message');
const certificateForm = get('client-certificate-form');
const certificateMessage = get('client-certificate-message');
const sourceList = get('catalog-source-list');
const sourceSearch = get('catalog-source-search');
const sourceCategory = get('catalog-source-category');
const sourceFeedback = get('catalog-source-message');
const catalogEditor = get('catalog-editor');
const productForm = get('catalog-product-form');
const productFeedback = get('catalog-product-feedback');
const driveForm = get('catalog-drive-form');
const driveFeedback = get('catalog-drive-feedback');
const deleteProduct = get('catalog-delete');
let editingProduct;
let catalogLoad;
const ownerCredential = get('owner-password');
const link = new URLSearchParams(location.hash.slice(1));
const setupToken = link.get('setup');
let resetToken = link.get('reset');
let settingUp = false;
let accounts = [];
let plans;
let editing;
let catalogProducts;
let catalogSources = {};
let ownerToken;
let ownerCodeMode = false;
let codeRequest = 0;

if (setupToken || resetToken) history.replaceState(null, '', location.pathname + location.search);
try {
  if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* The default theme works without local storage. */ }

const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Moscow' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const statusLabels = { active: 'Активен', closed: 'Закрыт', expired: 'Истёк' };

async function request(action, data) {
  const multipart = data instanceof FormData;
  const response = await fetch('account.php?action=' + action, data === undefined ? { cache: 'no-store' } : {
    method: 'POST',
    headers: {
      ...(multipart ? {} : { 'Content-Type': 'application/json' }),
      'X-Account-Request': '1',
      ...(ownerToken ? { 'X-Owner-Token': ownerToken } : {}),
    },
    body: multipart ? data : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || 'Запрос не выполнен.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function statusOf(account, now = Date.now()) {
  if (account.expires * 1000 <= now) return 'expired';
  return account.revoked ? 'closed' : 'active';
}

function renderAccounts() {
  const search = get('owner-search').value.trim().toLowerCase();
  const filter = get('owner-filter').value;
  const list = get('owner-accounts');
  const now = Date.now();
  let active = 0;
  const rows = [];
  for (const account of accounts) {
    const status = statusOf(account, now);
    if (status === 'active') active++;
    if ((filter !== 'all' && filter !== status) || !account.email.toLowerCase().includes(search)) continue;

    const row = document.createElement('li');
    const info = document.createElement('div');
    const email = document.createElement('strong');
    const details = document.createElement('small');
    const badge = document.createElement('span');
    const button = document.createElement('button');
    email.textContent = account.email;
    details.textContent = account.plan + ' · до ' + date.format(account.expires * 1000);
    if (account.certificate_id) details.textContent += ' · сертификат назначен';
    badge.className = 'owner-status';
    badge.dataset.status = status;
    badge.textContent = statusLabels[status];
    button.type = 'button';
    button.className = 'owner-secondary';
    button.dataset.account = account.id;
    button.textContent = 'Управлять';
    button.setAttribute('aria-label', 'Управлять доступом ' + account.email);
    info.append(email, details);
    row.append(info, badge, button);
    rows.push(row);
  }
  if (!rows.length) {
    const empty = document.createElement('li');
    empty.className = 'owner-empty muted';
    empty.textContent = accounts.length ? 'Пользователи не найдены.' : 'Пользователи появятся после выдачи первого кода.';
    rows.push(empty);
  }
  list.replaceChildren(...rows);
  get('owner-total').textContent = accounts.length;
  get('owner-active').textContent = active;
  get('owner-closed').textContent = accounts.length - active;
}

async function loadPlans() {
  if (plans) return;
  const response = await fetch('plans.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Не удалось загрузить тарифы.');
  const data = await response.json();
  plans = data.plans;
  const options = () => plans.map(plan => new Option(plan.title + ' · ' + rubles.format(plan.price), plan.id));
  get('buyer-plan').replaceChildren(...options());
  get('owner-edit-plan').replaceChildren(new Option('Оставить текущий тариф', ''), ...options());
}

function clearIssuedCode() {
  get('owner-code').value = '';
  get('issued-code').hidden = true;
}

async function refresh() {
  const state = await request('admin-state');
  settingUp = !state.initialized && Boolean(setupToken);
  const signedIn = state.signed_in && !resetToken;
  ownerToken = signedIn ? state.owner_token : null;
  get('owner-auth').hidden = signedIn || (!state.initialized && !settingUp && !resetToken);
  get('owner-logout').hidden = !signedIn;

  if (signedIn) {
    await loadPlans();
    catalogSources = state.catalog_sources ?? {};
    if (!get('owner-panel-catalog').hidden) loadSourceCatalog(true);
    accounts = state.accounts;
    renderAccounts();
  } else {
    accounts = [];
    catalogSources = {};
    catalogProducts = undefined;
    if (catalogEditor.open) catalogEditor.close();
    sourceList.replaceChildren();
    get('owner-accounts').replaceChildren();
    clearIssuedCode();
    get('owner-generated-code').value = '';
    get('owner-generated').hidden = true;
    ownerCodeMode = state.code_enabled && !resetToken && !settingUp;
    get('owner-auth-title').textContent = resetToken ? 'Сброс пароля владельца' :
      (settingUp ? 'Настроить доступ владельца' : 'Вход владельца');
    get('owner-password-label').textContent = ownerCodeMode ? 'Код владельца' : (resetToken ? 'Новый пароль' : 'Пароль');
    get('owner-submit').textContent = resetToken ? 'Сохранить новый пароль' : (settingUp ? 'Задать пароль' : 'Войти');
    ownerCredential.type = ownerCodeMode ? 'text' : 'password';
    ownerCredential.autocomplete = ownerCodeMode ? 'off' : (resetToken || settingUp ? 'new-password' : 'current-password');
    ownerCredential.placeholder = ownerCodeMode ? 'XXXX-XXXX-XXXX-XXXX' : '';
    ownerCredential.minLength = ownerCodeMode ? 0 : 12;
    if (ownerCodeMode) ownerCredential.removeAttribute('maxlength');
    else ownerCredential.maxLength = 72;
    get('owner-submit').disabled = ownerCodeMode;
    if (!state.initialized && !settingUp && !resetToken) {
      message.textContent = 'Открой одноразовую ссылку для настройки владельца.';
    }
  }
  get('owner-dashboard').hidden = !signedIn;
}

function formatOwnerCode() {
  const value = ownerCredential.value;
  const caret = ownerCredential.selectionStart ?? value.length;
  const raw = value.replace(/[^A-Za-z0-9]/g, '').slice(0, 16).toUpperCase();
  const formatted = (raw.match(/.{1,4}/g) || []).join('-');
  if (formatted !== value) {
    const count = Math.min(value.slice(0, caret).replace(/[^A-Za-z0-9]/g, '').length, raw.length);
    const position = count + Math.floor(Math.max(0, count - 1) / 4);
    ownerCredential.value = formatted;
    ownerCredential.setSelectionRange(position, position);
  }
  get('owner-submit').disabled = raw.length !== 16;
  message.textContent = '';
}

ownerCredential.spellcheck = false;
ownerCredential.setAttribute('autocorrect', 'off');
ownerCredential.setAttribute('autocapitalize', 'characters');
ownerCredential.addEventListener('input', event => {
  if (ownerCodeMode && !event.isComposing && !ownerCredential.readOnly) formatOwnerCode();
});
ownerCredential.addEventListener('compositionend', () => {
  if (ownerCodeMode && !ownerCredential.readOnly) formatOwnerCode();
});
ownerCredential.addEventListener('beforeinput', event => {
  if (!ownerCodeMode || ownerCredential.readOnly || !event.cancelable ||
      ownerCredential.selectionStart !== ownerCredential.selectionEnd) return;
  const caret = ownerCredential.selectionStart;
  const backward = event.inputType === 'deleteContentBackward' && ownerCredential.value[caret - 1] === '-';
  const forward = event.inputType === 'deleteContentForward' && ownerCredential.value[caret] === '-';
  if (!backward && !forward) return;
  event.preventDefault();
  const position = backward ? caret - 2 : caret + 1;
  ownerCredential.setRangeText('', position, position + 1, 'end');
  formatOwnerCode();
});

async function perform(button, feedback, operation) {
  if (button.disabled) return;
  button.disabled = true;
  feedback.textContent = '';
  try {
    await operation();
  } catch (error) {
    if (error.status === 401 && feedback !== message) {
      if (editor.open) editor.close();
      message.textContent = 'Сеанс завершён. Войди снова.';
      await refresh().catch(problem => { message.textContent = problem.message; });
    } else {
      feedback.textContent = error.message;
      if (error.status === 409 && feedback === productFeedback) loadSourceCatalog(true);
    }
  } finally {
    button.disabled = false;
  }
}

get('owner-login').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (ownerCodeMode && !/^[A-Z0-9]{4}(?:-[A-Z0-9]{4}){3}$/.test(ownerCredential.value)) return;
  perform(get('owner-submit'), message, async () => {
    const password = form.elements.password.value;
    const action = resetToken ? 'admin-reset' : (settingUp ? 'admin-setup' : 'admin-login');
    const token = resetToken || (settingUp ? setupToken : null);
    ownerCredential.readOnly = true;
    try {
      await request(action, { password, ...(token ? { token } : {}) });
      if (resetToken) message.textContent = 'Пароль владельца обновлён.';
      resetToken = null;
      form.reset();
      await refresh();
    } finally {
      ownerCredential.readOnly = false;
    }
  });
});

get('issue-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  perform(form.querySelector('button'), issueMessage, async () => {
    const { code, account } = await request('admin-issue', { email: form.elements.email.value, plan: form.elements.plan.value });
    accounts.unshift(account);
    get('owner-filter').value = 'all';
    get('owner-search').value = '';
    renderAccounts();
    get('owner-code').value = code;
    get('issued-code').hidden = false;
    issueMessage.textContent = 'Пользователь добавлен. Скопируй код, чтобы передать его клиенту.';
    form.reset();
  });
});

async function copyCode(input, feedback) {
  try {
    await navigator.clipboard.writeText(input.value);
    feedback.textContent = 'Код скопирован.';
  } catch {
    input.select();
    feedback.textContent = 'Скопируй выделенный код.';
  }
}

get('copy-code').addEventListener('click', () => copyCode(get('owner-code'), issueMessage));
get('owner-copy-generated').addEventListener('click', () => copyCode(get('owner-generated-code'), securityMessage));
get('client-copy-code').addEventListener('click', () => copyCode(get('client-code'), clientCodeMessage));
get('owner-generate').addEventListener('click', event => {
  if (!window.confirm('Выпустить новый код и заменить текущие данные входа владельца?')) return;
  perform(event.currentTarget, securityMessage, async () => {
    const { code, owner_token } = await request('admin-set-owner-code', {});
    ownerToken = owner_token;
    get('owner-generated-code').value = code;
    get('owner-generated').hidden = false;
    securityMessage.textContent = 'Сохрани код. Он показывается только при выпуске.';
  });
});

function showClientCode(code) {
  get('client-code').value = code ?? '';
  get('client-code-result').hidden = !code;
}

function showCertificate(account) {
  const id = account.certificate_id;
  get('client-cert-status').textContent = id ? 'Комплект назначен' : 'Комплект не назначен';
  get('client-cert-id').hidden = !id;
  get('client-cert-id').textContent = id ? 'ID комплекта ' + id : '';
  get('client-remove-certificate').hidden = !id;
  certificateForm.querySelector('button').textContent = id ? 'Заменить комплект' : 'Назначить комплект';
}

function updateCertificate(account) {
  accounts = accounts.map(item => item.id === account.id ?
    { ...item, certificate_id: account.certificate_id, has_certificate: account.has_certificate } : item);
  renderAccounts();
  if (editor.open && editing?.id === account.id) {
    showCertificate(account);
    certificateForm.reset();
    certificateMessage.textContent = account.certificate_id ? 'Комплект сохранён и привязан к клиенту.' : 'Комплект отключён.';
  }
}

certificateForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!editing) return;
  const data = new FormData(certificateForm);
  data.set('id', editing.id);
  perform(certificateForm.querySelector('button'), certificateMessage, async () => {
    const { account } = await request('admin-certificate', data);
    updateCertificate(account);
  });
});

get('client-remove-certificate').addEventListener('click', event => {
  if (!editing || !window.confirm('Отключить комплект подписи у этого клиента?')) return;
  const id = editing.id;
  perform(event.currentTarget, certificateMessage, async () => {
    const { account } = await request('admin-remove-certificate', { id });
    updateCertificate(account);
  });
});

function sourceLink(source) {
  if (!source) return '';
  const url = new URL('https://drive.google.com/file/d/' + encodeURIComponent(source.id) + '/view');
  if (source.resource_key) url.searchParams.set('resourcekey', source.resource_key);
  return url.href;
}

function imageLocation(value) {
  try {
    if (/^media\/catalog\/\d+\/[a-z0-9-]+\.webp$/.test(value)) return value;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function productIcon(wrapper, product) {
  wrapper.textContent = product.title[0] ?? '';
  const src = imageLocation(product.img);
  if (!src) return null;
  const image = document.createElement('img');
  image.alt = '';
  image.loading = 'lazy';
  image.src = src;
  image.addEventListener('error', () => image.remove(), { once: true });
  wrapper.append(image);
  return image;
}

function sourceRow(product) {
  const row = document.createElement('li');
  const button = document.createElement('button');
  const icon = document.createElement('span');
  const caption = document.createElement('span');
  const title = document.createElement('strong');
  const status = document.createElement('small');
  row.className = 'app-row';
  button.type = 'button';
  button.className = 'app-link owner-source-app';
  icon.className = 'app-icon';
  icon.setAttribute('aria-hidden', 'true');
  productIcon(icon, product);
  caption.className = 'app-caption';
  title.textContent = product.title;
  status.textContent = product.visible ? product.artistName || catalogCategories[product.category]?.[0] : 'Скрыто';
  caption.append(title, status);
  button.append(icon, caption);
  button.addEventListener('click', () => openProduct(product));
  row.append(button);
  return row;
}

function renderProductPreview(product) {
  const category = catalogCategories[product.category]?.[0] ?? '';
  const cover = get('catalog-preview-cover');
  const image = productIcon(get('catalog-preview-icon'), product);
  get('catalog-preview-title').textContent = product.title;
  get('catalog-preview-category').textContent = category;
  const state = get('catalog-preview-state');
  state.textContent = (product.visible ? 'В каталоге' : 'Скрыто') + ' · ' +
    (catalogSources[product.id] ? 'IPA добавлен' : 'Без IPA');
  state.dataset.status = product.visible ? 'active' : 'closed';
  cover.removeAttribute('style');
  if (image) image.decode().then(() => {
    if (editingProduct === product && image.isConnected) applyCoverColors(cover, image);
  }).catch(() => { /* Keep the fallback cover for unavailable or cross-origin images. */ });

  const facts = [['Категория', category], ['Версия', product.version], ['Размер', product.fileSize],
    ['Совместимость', product.system], ['Разработчик', product.artistName]];
  get('catalog-preview-facts').replaceChildren(...facts.map(([label, value]) => {
    const item = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value || 'Не указано';
    item.append(term, detail);
    return item;
  }));

  const heading = document.createElement('h3');
  const rail = document.createElement('div');
  heading.textContent = 'Скриншоты';
  const screenshots = (product.screenshots ?? []).map(imageLocation).filter(Boolean);
  if (screenshots.length) {
    rail.className = 'preview-rail';
    rail.setAttribute('role', 'region');
    rail.setAttribute('aria-label', 'Скриншоты приложения');
    rail.tabIndex = 0;
    for (const [index, src] of screenshots.entries()) {
      const screenshot = document.createElement('img');
      screenshot.src = src;
      screenshot.alt = 'Скриншот ' + (index + 1);
      screenshot.loading = 'lazy';
      rail.append(screenshot);
    }
  } else {
    rail.className = 'preview-placeholder';
    rail.textContent = 'Скриншоты для iPhone пока не добавлены';
  }
  get('catalog-preview-screens').replaceChildren(heading, rail);
  get('catalog-preview-description').textContent = product.description || 'Описание пока не добавлено';
}

const productFields = ['title', 'category', 'description', 'artistName', 'img', 'version', 'system', 'fileSize', 'bundleId'];

function showIconPreview() {
  const preview = get('catalog-icon-preview');
  const source = imageLocation(productForm.elements.img.value.trim());
  preview.hidden = !source;
  if (source) preview.src = source;
  else preview.removeAttribute('src');
}
get('catalog-icon-preview').addEventListener('error', event => { event.currentTarget.hidden = true; });
productForm.elements.img.addEventListener('change', showIconPreview);

function syncDriveForm() {
  const source = catalogSources[editingProduct?.id];
  driveForm.hidden = !editingProduct;
  driveForm.elements.source.value = sourceLink(source);
  get('catalog-drive-remove').hidden = !source;
}

function setProductMode(mode) {
  const preview = mode === 'preview';
  catalogEditor.dataset.mode = mode;
  catalogEditor.setAttribute('aria-labelledby', preview ? 'catalog-preview-title' : 'catalog-editor-title');
  get('catalog-product-preview').hidden = !preview;
  get('catalog-edit-fields').hidden = preview;
  get('catalog-edit').hidden = !preview;
  get('catalog-editor-scroll').scrollTop = 0;
}

function openEditor(product) {
  get('catalog-editor-title').textContent = product ? 'Редактирование приложения' : 'Добавить приложение';
  get('catalog-product-id').firstChild.textContent = product ? 'ID приложения ' : 'ID App Store (если известен) ';
  deleteProduct.hidden = !product;
  for (const field of productFields) productForm.elements[field].value = product?.[field] ?? '';
  productForm.elements.category.value = product?.category || sourceCategory.value || Object.keys(catalogCategories)[0];
  productForm.elements.id.value = product?.id ?? '';
  productForm.elements.id.readOnly = Boolean(product);
  productForm.elements.visible.checked = product?.visible ?? true;
  productForm.elements.screenshots.value = (product?.screenshots ?? []).join('\n');
  productFeedback.textContent = '';
  driveFeedback.textContent = '';
  syncDriveForm();
  showIconPreview();
  setProductMode('edit');
  if (!catalogEditor.open) catalogEditor.showModal();
  else productForm.elements.title.focus({ preventScroll: true });
}

function openProduct(product, feedback = '') {
  editingProduct = product;
  if (!product) {
    openEditor();
    return;
  }
  renderProductPreview(product);
  get('catalog-preview-message').textContent = feedback;
  setProductMode('preview');
  if (!catalogEditor.open) catalogEditor.showModal();
  else get('catalog-edit').focus({ preventScroll: true });
}

get('catalog-new').addEventListener('click', () => openProduct());
get('catalog-edit').addEventListener('click', () => { if (editingProduct) openEditor(editingProduct); });
get('catalog-edit-cancel').addEventListener('click', () => {
  if (editingProduct) openProduct(editingProduct);
  else catalogEditor.close();
});
get('catalog-editor-close').addEventListener('click', () => catalogEditor.close());
catalogEditor.addEventListener('click', event => { if (event.target === catalogEditor) catalogEditor.close(); });

productForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(productFields.map(field => [field, productForm.elements[field].value.trim()]));
  const record = editingProduct;
  Object.assign(data, {
    id: record?.id ?? productForm.elements.id.value.trim(),
    create: !record,
    revision: record?.revision ?? '',
    visible: productForm.elements.visible.checked,
    screenshots: productForm.elements.screenshots.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean),
  });
  const button = productForm.querySelector('[type="submit"]');
  perform(button, productFeedback, async () => {
    const { product } = await request('admin-catalog-save', data);
    catalogProducts ??= [];
    catalogProducts = catalogProducts.filter(item => item.id !== product.id);
    catalogProducts.push(product);
    renderSourceCatalog();
    if (catalogEditor.open && editingProduct === record) {
      openProduct(product, 'Карточка сохранена.');
    }
  });
});

deleteProduct.addEventListener('click', () => {
  const product = editingProduct;
  if (!product || !window.confirm('Удалить «' + product.title + '» из каталога?')) return;
  perform(deleteProduct, productFeedback, async () => {
    await request('admin-catalog-delete', { id: product.id, revision: product.revision });
    catalogProducts = catalogProducts.filter(item => item.id !== product.id);
    delete catalogSources[product.id];
    if (editingProduct === product && catalogEditor.open) catalogEditor.close();
    renderSourceCatalog();
    sourceFeedback.textContent = 'Приложение удалено.';
  });
});

function saveDriveSource(value, button) {
  const id = editingProduct?.id;
  if (!id) return;
  perform(button, driveFeedback, async () => {
    const { source } = await request('admin-catalog-source', { id, source: value });
    catalogSources[id] = source;
    renderSourceCatalog();
    if (catalogEditor.open && editingProduct?.id === id) {
      syncDriveForm();
      driveFeedback.textContent = source ? 'Ссылка сохранена.' : 'Ссылка удалена.';
    }
  });
}
driveForm.addEventListener('submit', event => {
  event.preventDefault();
  saveDriveSource(driveForm.elements.source.value.trim(), driveForm.querySelector('[type="submit"]'));
});
get('catalog-drive-remove').addEventListener('click', event => {
  if (window.confirm('Удалить ссылку Google Drive для этого приложения?')) saveDriveSource(null, event.currentTarget);
});

const sourceCollator = new Intl.Collator(['en', 'ru'], { sensitivity: 'base', numeric: true });

function renderSourceCatalog() {
  if (!catalogProducts || !ownerToken) return;
  const query = sourceSearch.value.trim().toLowerCase();
  const chosen = sourceCategory.value;
  const groups = new Map();
  for (const product of catalogProducts) {
    if ((chosen && chosen !== product.category) || !product.title.toLowerCase().includes(query)) continue;
    if (!groups.has(product.category)) groups.set(product.category, []);
    groups.get(product.category).push(product);
  }
  const categories = [...new Set([...Object.keys(catalogCategories), ...groups.keys()])];
  const previous = new Map([...sourceList.querySelectorAll('[data-catalog-rail]')]
    .map(rail => [rail.dataset.catalogRail, rail.scrollLeft]));
  const sections = [];
  for (const id of categories) {
    if (!groups.has(id)) continue;
    const products = groups.get(id).sort((a, b) => sourceCollator.compare(a.title, b.title));
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const rail = document.createElement('div');
    section.className = 'owner-source-category';
    heading.textContent = catalogCategories[id]?.[0] ?? id;
    rail.className = 'shelf owner-catalog-shelf';
    rail.dataset.catalogRail = id;
    rail.tabIndex = 0;
    rail.setAttribute('role', 'region');
    rail.setAttribute('aria-label', heading.textContent);
    for (let index = 0; index < products.length; index += 3) {
      const column = document.createElement('ul');
      column.className = 'app-list';
      column.append(...products.slice(index, index + 3).map(sourceRow));
      rail.append(column);
    }
    section.append(heading, rail);
    sections.push(section);
  }
  sourceList.replaceChildren(...sections);
  for (const rail of sourceList.querySelectorAll('[data-catalog-rail]')) {
    if (previous.has(rail.dataset.catalogRail)) rail.scrollLeft = previous.get(rail.dataset.catalogRail);
  }
  sourceFeedback.textContent = sections.length ? '' : 'Приложения не найдены.';
}

function loadSourceCatalog(force = false) {
  if (catalogLoad || (!force && catalogProducts)) return;
  sourceFeedback.textContent = 'Загрузка приложений…';
  catalogLoad = request('admin-catalog-list', {}).then(({ products }) => {
    if (!ownerToken) return;
    catalogProducts = products;
    renderSourceCatalog();
  }).catch(error => { sourceFeedback.textContent = error.message; }).finally(() => { catalogLoad = null; });
}

const categoryOptions = () => Object.entries(catalogCategories).map(([id, [label]]) => new Option(label, id));
sourceCategory.replaceChildren(new Option('Все категории', ''), ...categoryOptions());
productForm.elements.category.replaceChildren(...categoryOptions());
sourceSearch.addEventListener('input', renderSourceCatalog);
sourceCategory.addEventListener('change', renderSourceCatalog);

const ownerTabs = [...document.querySelectorAll('[data-owner-panel]')];
for (const tab of ownerTabs) {
  tab.addEventListener('click', () => {
    for (const item of ownerTabs) {
      item.setAttribute('aria-pressed', String(item === tab));
      get(item.getAttribute('aria-controls')).hidden = item !== tab;
    }
    if (tab.dataset.ownerPanel === 'catalog') loadSourceCatalog(true);
  });
}

function loadClientCode(account) {
  const version = ++codeRequest;
  showClientCode(null);
  clientCodeMessage.textContent = 'Загрузка кода…';
  request('admin-code', { id: account.id }).then(({ code }) => {
    if (version !== codeRequest || !editor.open) return;
    showClientCode(code);
    clientCodeMessage.textContent = code ? '' : 'Для этого клиента можно выпустить новый код.';
  }).catch(error => {
    if (version === codeRequest && editor.open) clientCodeMessage.textContent = error.message;
  });
}

get('client-rotate-code').addEventListener('click', event => {
  if (!editing || !window.confirm('Заменить код клиента и завершить его текущий сеанс?')) return;
  const account = editing;
  const version = ++codeRequest;
  const oldCode = get('client-code').value;
  perform(event.currentTarget, clientCodeMessage, async () => {
    showClientCode(null);
    try {
      const { code } = await request('admin-rotate-code', { id: account.id });
      if (version !== codeRequest || !editor.open) return;
      showClientCode(code);
      clientCodeMessage.textContent = 'Новый код готов. Скопируй и передай его клиенту.';
    } catch (error) {
      if (version !== codeRequest || !editor.open) return;
      showClientCode(oldCode);
      throw error;
    }
  });
});

get('owner-search').addEventListener('input', renderAccounts);
get('owner-filter').addEventListener('change', renderAccounts);
get('owner-accounts').addEventListener('click', event => {
  const button = event.target.closest('[data-account]');
  if (!button) return;
  editing = accounts.find(account => account.id === button.dataset.account);
  if (!editing) return;
  const currentPlan = plans.find(plan => plan.id === editing.plan_id) ?? plans.find(plan => plan.title === editing.plan);
  editForm.elements.plan.value = currentPlan?.id ?? '';
  editForm.elements.enabled.value = statusOf(editing) === 'active' ? 'yes' : 'no';
  editForm.elements.extend.checked = false;
  get('owner-editor-details').textContent = editing.email + ' · до ' + date.format(editing.expires * 1000);
  editMessage.textContent = '';
  listMessage.textContent = '';
  editor.showModal();
  certificateForm.reset();
  certificateMessage.textContent = '';
  showCertificate(editing);
  loadClientCode(editing);
});
get('owner-editor-close').addEventListener('click', () => editor.close());
editor.addEventListener('close', () => {
  if (editor.open) return;
  codeRequest++;
  showClientCode(null);
  certificateForm.reset();
});
editForm.addEventListener('submit', event => {
  event.preventDefault();
  const account = editing;
  const data = {
    id: account.id,
    expires: account.expires,
    enabled: editForm.elements.enabled.value === 'yes',
    plan: editForm.elements.plan.value,
    extend: editForm.elements.extend.checked,
  };
  if (data.extend && !data.plan) {
    editMessage.textContent = 'Выбери тариф для продления.';
    editForm.elements.plan.focus();
    return;
  }
  perform(editForm.querySelector('button[type="submit"]'), editMessage, async () => {
    try {
      const result = await request('admin-update', data);
      accounts = accounts.map(item => item.id === account.id ? result.account : item);
      editor.close();
      renderAccounts();
      listMessage.textContent = 'Настройки доступа сохранены.';
    } catch (error) {
      if (error.status === 409) {
        editor.close();
        await refresh();
        listMessage.textContent = error.message;
        return;
      }
      throw error;
    }
  });
});

get('owner-logout').addEventListener('click', event => {
  perform(event.currentTarget, message, async () => {
    await request('admin-logout', {});
    await refresh();
  });
});

message.textContent = '';
refresh().catch(error => { message.textContent = error.message; });
