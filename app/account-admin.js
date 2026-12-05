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
const vkSourceForm = get('owner-vk-source');
const ownerCredential = get('owner-password');
const link = new URLSearchParams(location.hash.slice(1));
const setupToken = link.get('setup');
let resetToken = link.get('reset');
let settingUp = false;
let accounts = [];
let plans;
let editing;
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
    vkSourceForm.elements.source.value = state.vk_drive_id ?? '';
    accounts = state.accounts;
    renderAccounts();
  } else {
    accounts = [];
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

vkSourceForm.addEventListener('submit', event => {
  event.preventDefault();
  const feedback = get('vk-source-message');
  perform(vkSourceForm.querySelector('button'), feedback, async () => {
    const { vk_drive_id } = await request('admin-vk-source', { source: vkSourceForm.elements.source.value });
    vkSourceForm.elements.source.value = vk_drive_id;
    feedback.textContent = 'Источник IPA сохранён.';
  });
});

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
