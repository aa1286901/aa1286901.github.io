'use strict';

const get = id => document.getElementById(id);
const message = get('owner-message');
const editor = get('owner-editor');
const editForm = get('owner-edit-form');
const editMessage = get('owner-edit-message');
const issueMessage = get('issue-message');
const listMessage = get('owner-list-message');
const link = new URLSearchParams(location.hash.slice(1));
const setupToken = link.get('setup');
let resetToken = link.get('reset');
let settingUp = false;
let accounts = [];
let plans;
let editing;

if (setupToken || resetToken) history.replaceState(null, '', location.pathname + location.search);
try {
  if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* The default theme works without local storage. */ }

const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Moscow' });
const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const statusLabels = { active: 'Активен', closed: 'Закрыт', expired: 'Истёк' };

async function request(action, data) {
  const response = await fetch('account.php?action=' + action, data === undefined ? { cache: 'no-store' } : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Account-Request': '1' },
    body: JSON.stringify(data),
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
  get('owner-auth').hidden = signedIn || (!state.initialized && !settingUp && !resetToken);
  get('owner-logout').hidden = !signedIn;

  if (signedIn) {
    await loadPlans();
    accounts = state.accounts;
    renderAccounts();
  } else {
    accounts = [];
    get('owner-accounts').replaceChildren();
    clearIssuedCode();
    get('owner-auth-title').textContent = resetToken ? 'Сброс пароля владельца' :
      (settingUp ? 'Настроить доступ владельца' : 'Вход владельца');
    get('owner-password-label').textContent = resetToken ? 'Новый пароль' : 'Пароль';
    get('owner-submit').textContent = resetToken ? 'Сохранить новый пароль' : (settingUp ? 'Задать пароль' : 'Войти');
    get('owner-password').autocomplete = resetToken || settingUp ? 'new-password' : 'current-password';
    if (!state.initialized && !settingUp && !resetToken) {
      message.textContent = 'Открой одноразовую ссылку для настройки владельца.';
    }
  }
  get('owner-dashboard').hidden = !signedIn;
}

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
  perform(get('owner-submit'), message, async () => {
    const password = form.elements.password.value;
    const action = resetToken ? 'admin-reset' : (settingUp ? 'admin-setup' : 'admin-login');
    const token = resetToken || (settingUp ? setupToken : null);
    await request(action, { password, ...(token ? { token } : {}) });
    if (resetToken) message.textContent = 'Пароль владельца обновлён.';
    resetToken = null;
    form.reset();
    await refresh();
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

get('copy-code').addEventListener('click', async () => {
  const input = get('owner-code');
  try {
    await navigator.clipboard.writeText(input.value);
    issueMessage.textContent = 'Код скопирован.';
  } catch {
    input.select();
    issueMessage.textContent = 'Скопируй выделенный код.';
  }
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
});
get('owner-editor-close').addEventListener('click', () => editor.close());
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
