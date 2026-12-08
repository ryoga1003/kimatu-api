/* ==========================================================
   共通処理：認証情報の保存、API 呼び出し、表示ヘルパー
   ========================================================== */

const Auth = {
  KEY_TOKEN: 'subscription.token',
  KEY_USER: 'subscription.username',

  getToken() {
    return localStorage.getItem(this.KEY_TOKEN);
  },

  getUsername() {
    return localStorage.getItem(this.KEY_USER);
  },

  save(token, username) {
    localStorage.setItem(this.KEY_TOKEN, token);
    localStorage.setItem(this.KEY_USER, username);
  },

  clear() {
    localStorage.removeItem(this.KEY_TOKEN);
    localStorage.removeItem(this.KEY_USER);
  },
};

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * API を呼び出す。
 * - auth: true のとき Bearer トークンを付与する
 * - 401 を受け取ったらトークンを破棄してログイン画面へ戻す
 */
async function apiRequest(url, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth && Auth.getToken()) {
    headers['Authorization'] = `Bearer ${Auth.getToken()}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth) {
    Auth.clear();
    location.replace('login.html');
    throw new ApiError(401, 'セッションの有効期限が切れました。再度ログインしてください。');
  }

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.message || `エラーが発生しました（${res.status}）`);
  }
  return data;
}

/** ログインしていなければログイン画面へ。ログイン済みなら true */
function requireAuth() {
  if (!Auth.getToken()) {
    location.replace('login.html');
    return false;
  }
  return true;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

/** 金額を「¥1,490」の形式に整える */
function yen(amount) {
  return `¥${Number(amount).toLocaleString('ja-JP')}`;
}

/** "2026-12-10" → "2026/12/10" */
function formatDate(isoDate) {
  return isoDate.replace(/-/g, '/');
}

function showError(el, message) {
  el.textContent = message;
  el.hidden = false;
}

function clearError(el) {
  el.textContent = '';
  el.hidden = true;
}

function setLoading(button, loading) {
  button.disabled = loading;
  button.classList.toggle('is-loading', loading);
}

function showToast(message, type = 'success') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.toggle('error', type === 'error');
  el.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}
