'use strict';

const get = id => document.getElementById(id);
const message = get('owner-message');
const setupToken = new URLSearchParams(location.hash.slice(1)).get('setup');
if (setupToken) history.replaceState(null, '', location.pathname + location.search);
let settingUp = false;
let plansLoaded = false;
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'Europe/Moscow' });

async function request(action, data) {
  const response = await fetch('account.php?action=' + action, data === undefined ? { cache: 'no-store' } : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Account-Request': '1' },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Запрос не выполнен.');
  return result;
}

function showAccounts(accounts) {
  const list = get('owner-accounts');
  list.replaceChildren();
  if (!accounts.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Пока ничего не выдано.';
    list.append(empty);
  }
  for (const account of accounts) {
    const row = document.createElement('li');
    const info = document.createElement('div');
    const email = document.createElement('strong');
    const details = document.createElement('small');
    email.textContent = account.email;
    details.textContent = account.plan + ' · до ' + date.format(account.expires * 1000) + (account.revoked ? ' · отозван' : '');
    info.append(email, details);
    row.append(info);
    if (!account.revoked && account.expires * 1000 > Date.now()) {
      const revoke = document.createElement('button');
      revoke.type = 'button';
      revoke.dataset.revoke = account.id;
      revoke.textContent = 'Отозвать';
      row.append(revoke);
    }
    list.append(row);
  }
}

async function refresh() {
  const state = await request('admin-state');
  settingUp = !state.initialized && Boolean(setupToken);
  get('owner-auth').hidden = state.signed_in || (!state.initialized && !settingUp);
  get('owner-issue').hidden = !state.signed_in;
  get('owner-list').hidden = !state.signed_in;
  if (state.signed_in) {
    if (!plansLoaded) {
      const response = await fetch('plans.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('Не удалось загрузить тарифы.');
      const { plans } = await response.json();
      get('buyer-plan').replaceChildren(...plans.map(plan => new Option(plan.title, plan.id)));
      plansLoaded = true;
    }
    showAccounts(state.accounts);
  } else {
    get('owner-auth-title').textContent = settingUp ? 'Настроить доступ владельца' : 'Вход владельца';
    get('owner-submit').textContent = settingUp ? 'Задать пароль' : 'Войти';
    get('owner-password').autocomplete = settingUp ? 'new-password' : 'current-password';
    if (!state.initialized && !settingUp) message.textContent = 'Открой одноразовую ссылку для настройки владельца.';
  }
}

async function perform(button, operation) {
  if (button.disabled) return;
  button.disabled = true;
  message.textContent = '';
  try {
    await operation();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

get('owner-login').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  perform(get('owner-submit'), async () => {
    const password = form.elements.password.value;
    await request(settingUp ? 'admin-setup' : 'admin-login', { password, ...(settingUp ? { token: setupToken } : {}) });
    form.reset();
    await refresh();
  });
});

get('issue-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  perform(form.querySelector('button'), async () => {
    const { code } = await request('admin-issue', { email: form.elements.email.value, plan: form.elements.plan.value });
    get('issued-code').hidden = false;
    get('owner-code').value = code;
    message.textContent = 'Код выдан. Передай его клиенту.';
    form.reset();
    await refresh();
  });
});

get('copy-code').addEventListener('click', async () => {
  const input = get('owner-code');
  try {
    await navigator.clipboard.writeText(input.value);
    message.textContent = 'Код скопирован.';
  } catch {
    input.select();
    message.textContent = 'Скопируй выделенный код.';
  }
});

get('owner-accounts').addEventListener('click', event => {
  const button = event.target.closest('[data-revoke]');
  if (!button || !window.confirm('Отозвать код и завершить доступ клиента?')) return;
  perform(button, async () => {
    await request('admin-revoke', { id: button.dataset.revoke });
    await refresh();
  });
});

get('owner-logout').addEventListener('click', event => {
  perform(event.currentTarget, async () => {
    await request('admin-logout', {});
    get('owner-code').value = '';
    get('issued-code').hidden = true;
    await refresh();
  });
});

refresh().catch(error => { message.textContent = error.message; });
