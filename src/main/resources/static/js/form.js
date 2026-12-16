(function () {
  if (!requireAuth()) return;

  // ジャンルごとの色（選択時に画面全体へ反映）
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

  // ジャンルごとのサービス候補（domain はロゴ取得に使用）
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
  const OTHER = 'その他';
  const PRESET_MONTHS = [1, 3, 6, 12];
  const DEFAULT_COLOR = { color: '#4f46e5', bg: '#eef2ff' };

  const form = document.getElementById('sub-form');
  const errorEl = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');
  const titleEl = document.getElementById('form-title');
  const categoryEl = document.getElementById('category');
  const nameEl = document.getElementById('serviceName');
  const picker = document.getElementById('service-picker');
  const panel = document.getElementById('suggest-panel');
  const hintEl = document.getElementById('service-hint');
  const amountEl = document.getElementById('amount');
  const intervalEl = document.getElementById('billingMonths');
  const customField = document.getElementById('custom-field');
  const customEl = document.getElementById('customMonths');
  const startEl = document.getElementById('startDate');
  const previewEl = document.getElementById('next-preview');
  const memoEl = document.getElementById('memo');

  const id = new URLSearchParams(location.search).get('id');
  const isEdit = Boolean(id);

  // 候補を選んだ直後は、マウスを離すまで候補を再び開かないためのフラグ
  let suppressOpen = false;

  // ジャンルの一覧（各項目をジャンルの色で表示）
  Object.keys(GENRES).forEach((genre) => {
    const opt = new Option(genre, genre);
    opt.style.color = GENRES[genre].color;
    opt.style.backgroundColor = GENRES[genre].bg;
    categoryEl.add(opt);
  });
  categoryEl.options[0].style.color = '#64748b';
  categoryEl.options[0].style.backgroundColor = '#ffffff';
  applyGenre('');

  if (isEdit) {
    titleEl.textContent = 'サブスクを編集';
    submitBtn.textContent = '更新する';
    document.title = '編集 | サブスク管理';
    loadSubscription();
  } else {
    startEl.value = toIso(new Date());
  }
  updatePreview();

  // ---------- 次回更新日の自動計算（サーバーと同じルール） ----------
  // 登録日から「間隔 × k か月後」（k は 1 から）を求め、今日以降で最初の日付を返す
  function addMonths(base, months) {
    const target = new Date(base.getFullYear(), base.getMonth() + months, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    return new Date(target.getFullYear(), target.getMonth(), Math.min(base.getDate(), lastDay));
  }

  function nextBillingDate(start, months, today) {
    for (let k = 1; ; k++) {
      const candidate = addMonths(start, k * months);
      if (candidate >= today) return candidate;
    }
  }

  function toIso(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseIso(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  // 支払い間隔（月数）を取得。不正な値なら null
  function getMonths() {
    const value = intervalEl.value === 'custom' ? customEl.value : intervalEl.value;
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 60 ? n : null;
  }

  function updatePreview() {
    const months = getMonths();
    if (!startEl.value || !months) {
      previewEl.textContent = '—';
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const next = nextBillingDate(parseIso(startEl.value), months, today);
    previewEl.textContent = formatDate(toIso(next));
  }

  intervalEl.addEventListener('change', () => {
    customField.hidden = intervalEl.value !== 'custom';
    updatePreview();
  });
  customEl.addEventListener('input', updatePreview);
  startEl.addEventListener('input', updatePreview);

  // ---------- ジャンルの色 ----------
  function applyGenreColor(genre) {
    const meta = GENRES[genre] || DEFAULT_COLOR;
    form.style.setProperty('--genre-color', meta.color);
    form.style.setProperty('--genre-bg', meta.bg);
    categoryEl.classList.toggle('has-genre', Boolean(genre));
  }

  // ---------- サービス名の入力欄の状態 ----------
  //   disabled : ジャンル未選択（入力不可）
  //   preset   : 候補から選ぶ（直接入力不可）
  //   free     : 自由入力
  function setPickerState(state) {
    picker.classList.toggle('is-disabled', state === 'disabled');
    picker.classList.toggle('is-free', state === 'free');
    nameEl.disabled = state === 'disabled';
    nameEl.readOnly = state === 'preset';

    const notes = {
      disabled: '先にジャンルを選択してください',
      preset: 'サービス名の欄にマウスを重ねると候補が表示されます。一覧にない場合は「その他」を選んでください',
      free: 'サービス名を入力してください（候補に戻すにはジャンルを選び直してください）',
    };
    hintEl.textContent = notes[state];
  }

  // ---------- 候補の表示・非表示 ----------
  // マウスを重ねると開き、候補を選ぶと閉じる。マウスを離すまで再び開かない
  function openPanel() {
    if (suppressOpen) return;
    if (picker.classList.contains('is-disabled') || picker.classList.contains('is-free')) return;
    picker.classList.add('is-open');
  }

  function closePanel() {
    picker.classList.remove('is-open');
  }

  // ロゴ（ファビコン）。読み込めない場合は頭文字を表示
  function iconHtml(service) {
    const src = `https://www.google.com/s2/favicons?domain=${service.domain}&sz=64`;
    const letter = escapeHtml(service.name.charAt(0));
    return `<span class="service-icon">` +
        `<img src="${src}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false">` +
        `<span class="service-letter" hidden>${letter}</span>` +
        `</span>`;
  }

  // ジャンルに応じて候補一覧を作る
  function applyGenre(genre) {
    closePanel();
    suppressOpen = false;
    panel.innerHTML = '';
    applyGenreColor(genre);

    if (!genre) {
      setPickerState('disabled');
      return;
    }
    if (genre === OTHER) {
      setPickerState('free');
      return;
    }

    const items = CATALOG[genre].map((service) =>
        `<button type="button" class="suggest-item" data-value="${escapeHtml(service.name)}">` +
        `${iconHtml(service)}<span class="suggest-name">${escapeHtml(service.name)}</span></button>`
    );
    items.push(
        '<button type="button" class="suggest-item suggest-other" data-other>' +
        '<span class="service-icon service-icon-other">＋</span>' +
        '<span class="suggest-name">その他（自分で入力）</span></button>'
    );
    panel.innerHTML = `<div class="suggest-head">${escapeHtml(genre)}</div>` + items.join('');
    setPickerState('preset');
  }

  categoryEl.addEventListener('change', () => {
    nameEl.value = '';
    applyGenre(categoryEl.value);
  });

  // 候補をクリックしたとき（どの候補でも閉じて、マウスを離すまで再び開かない）
  panel.addEventListener('click', (event) => {
    const item = event.target.closest('.suggest-item');
    if (!item) return;

    closePanel();
    suppressOpen = true;
    if (item.hasAttribute('data-other')) {
      setPickerState('free');
      nameEl.value = '';
      nameEl.focus();
    } else {
      setPickerState('preset');
      nameEl.value = item.dataset.value;
      nameEl.blur();
    }
  });

  picker.addEventListener('mouseenter', openPanel);
  picker.addEventListener('mouseleave', () => {
    suppressOpen = false;
    closePanel();
  });
  nameEl.addEventListener('focus', openPanel);

  // ---------- 編集モード ----------
  async function loadSubscription() {
    submitBtn.disabled = true;
    try {
      const s = await apiRequest(`/api/subscriptions/${id}`);
      fill(s);
      submitBtn.disabled = false;
    } catch (err) {
      if (err.status !== 401) showError(errorEl, err.message);
    }
  }

  function fill(s) {
    // 一覧にないジャンル（古いデータ）は「その他」として扱う
    const genre = GENRES[s.category] ? s.category : (s.category ? OTHER : '');

    categoryEl.value = genre;
    applyGenre(genre);
    nameEl.value = s.serviceName;

    const isPreset = genre !== '' && genre !== OTHER
        && CATALOG[genre].some((service) => service.name === s.serviceName);
    if (genre && !isPreset) setPickerState('free');

    amountEl.value = s.amount;
    if (PRESET_MONTHS.includes(s.billingMonths)) {
      intervalEl.value = String(s.billingMonths);
    } else {
      intervalEl.value = 'custom';
      customEl.value = s.billingMonths;
    }
    customField.hidden = intervalEl.value !== 'custom';

    startEl.value = s.startDate;
    memoEl.value = s.memo || '';
    updatePreview();
  }

  // ---------- 送信 ----------
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(errorEl);

    if (!categoryEl.value) {
      showError(errorEl, 'ジャンルを選択してください');
      categoryEl.focus();
      return;
    }
    if (!nameEl.value.trim()) {
      showError(errorEl, 'サービス名を入力してください');
      return;
    }
    const months = getMonths();
    if (!months) {
      showError(errorEl, '支払い間隔は1〜60か月で入力してください');
      return;
    }
    if (!form.reportValidity()) return;

    const body = {
      serviceName: nameEl.value.trim(),
      amount: Number(amountEl.value),
      billingMonths: months,
      startDate: startEl.value,
      category: categoryEl.value,
      memo: memoEl.value.trim() || null,
    };

    setLoading(submitBtn, true);
    try {
      if (isEdit) {
        await apiRequest(`/api/subscriptions/${id}`, { method: 'PUT', body });
      } else {
        await apiRequest('/api/subscriptions', { method: 'POST', body });
      }
      sessionStorage.setItem('flash', isEdit ? '更新しました' : '登録しました');
      location.href = 'index.html';
    } catch (err) {
      showError(errorEl, err.message);
      setLoading(submitBtn, false);
    }
  });
})();