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

const GENRES = {
  動画: { color: '#e11d48', bg: '#fff1f2' },
  音楽: { color: '#16a34a', bg: '#f0fdf4' },
  ソフトウェア: { color: '#2563eb', bg: '#eff6ff' },
  AI: { color: '#9333ea', bg: '#faf5ff' },
  ストレージ: { color: '#0891b2', bg: '#ecfeff' },
  ゲーム: { color: '#ea580c', bg: '#fff7ed' },
  'ニュース・雑誌': { color: '#ca8a04', bg: '#fefce8' },
  その他: { color: '#64748b', bg: '#f1f5f9' },
};

const CATALOG = {
  動画: [
    { name: 'Netflix', domain: 'netflix.com' },
    { name: 'Amazon Prime Video', domain: 'amazon.co.jp' },
    { name: 'Disney+', domain: 'disneyplus.com' },
    { name: 'U-NEXT', domain: 'u-next.jp' },
    { name: 'YouTube Premium', domain: 'youtube.com' },
    { name: 'Hulu', domain: 'hulu.jp' },
    { name: 'ABEMAプレミアム', domain: 'abema.tv' },
    { name: 'dアニメストア', domain: 'animestore.docomo.ne.jp' },
    { name: 'DAZN', domain: 'dazn.com' },
    { name: 'Apple TV+', domain: 'apple.com' },
  ],
  音楽: [
    { name: 'Spotify Premium', domain: 'spotify.com' },
    { name: 'Apple Music', domain: 'apple.com' },
    { name: 'YouTube Music Premium', domain: 'youtube.com' },
    { name: 'Amazon Music Unlimited', domain: 'amazon.co.jp' },
    { name: 'LINE MUSIC', domain: 'line.me' },
    { name: 'AWA', domain: 'awa.fm' },
  ],
  ソフトウェア: [
    { name: 'Microsoft 365', domain: 'microsoft.com' },
    { name: 'Adobe Creative Cloud', domain: 'adobe.com' },
    { name: 'Canva Pro', domain: 'canva.com' },
    { name: 'Notion', domain: 'notion.so' },
  ],
  AI: [
    { name: 'ChatGPT Plus', domain: 'openai.com' },
    { name: 'Claude Pro', domain: 'anthropic.com' },
    { name: 'Gemini Advanced', domain: 'google.com' },
    { name: 'Microsoft Copilot Pro', domain: 'microsoft.com' },
    { name: 'Perplexity Pro', domain: 'perplexity.ai' },
  ],
  ストレージ: [
    { name: 'iCloud+', domain: 'icloud.com' },
    { name: 'Google One', domain: 'google.com' },
    { name: 'Dropbox', domain: 'dropbox.com' },
    { name: 'Microsoft OneDrive', domain: 'microsoft.com' },
  ],
  ゲーム: [
    { name: 'Nintendo Switch Online', domain: 'nintendo.com' },
    { name: 'PlayStation Plus', domain: 'playstation.com' },
    { name: 'Xbox Game Pass', domain: 'xbox.com' },
    { name: 'Apple Arcade', domain: 'apple.com' },
  ],
  'ニュース・雑誌': [
    { name: '日経電子版', domain: 'nikkei.com' },
    { name: '朝日新聞デジタル', domain: 'asahi.com' },
    { name: '読売新聞オンライン', domain: 'yomiuri.co.jp' },
    { name: '毎日新聞デジタル', domain: 'mainichi.jp' },
    { name: 'dマガジン', domain: 'd-magazine.com' },
  ],
  その他: [],
};

// サービス名から、候補に登録されたロゴ用ドメインを探す（見つからなければ null）
function findServiceDomain(name) {
  for (const list of Object.values(CATALOG)) {
    const hit = list.find((service) => service.name === name);
    if (hit) return hit.domain;
  }
  return null;
}

function logoUrl(domain) {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
}