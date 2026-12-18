(function () {
  if (!requireAuth()) return;

  const listEl = document.getElementById('sub-list');
  const searchEl = document.getElementById('search');
  const dialog = document.getElementById('confirm-dialog');
  const confirmText = document.getElementById('confirm-text');

  let subscriptions = [];
  let pendingDeleteId = null;

  document.getElementById('user-name').textContent = Auth.getUsername() || 'ユーザー';

  document.getElementById('logout-btn').addEventListener('click', () => {
    Auth.clear();
    location.replace('login.html');
  });

  const flash = sessionStorage.getItem('flash');
  if (flash) {
    sessionStorage.removeItem('flash');
    showToast(flash);
  }

  // 日付の差（今日を0として、未来は正の数、過去は負の数）
  function daysUntil(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86400000);
  }

  function dueInfo(isoDate) {
    const days = daysUntil(isoDate);
    if (days < 0) return { level: 'overdue', text: '更新日を過ぎています' };
    if (days === 0) return { level: 'urgent', text: '今日が更新日です' };
    if (days <= 3) return { level: 'urgent', text: `あと ${days} 日` };
    if (days <= 7) return { level: 'soon', text: `あと ${days} 日` };
    return { level: 'normal', text: `あと ${days} 日` };
  }

  // 年額換算の合計と契約数
  function renderSummary(summary) {
    document.getElementById('stat-yearly').textContent = yen(summary.yearlyTotal);
    document.getElementById('stat-count').textContent = `${summary.count} 件`;
  }

  // ---------- サービスのロゴ ----------
  function serviceIconHtml(name) {
    const domain = findServiceDomain(name);
    const letter = escapeHtml(name.charAt(0));
    if (!domain) {
      return `<span class="service-icon"><span class="service-letter">${letter}</span></span>`;
    }
    return `<span class="service-icon">` +
        `<img src="${logoUrl(domain)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false">` +
        `<span class="service-letter" hidden>${letter}</span>` +
        `</span>`;
  }

  // ---------- 契約カード ----------
  function cardHtml(s) {
    const due = dueInfo(s.nextBillingDate);
    const n = s.billingMonths;
    const genre = GENRES[s.category] || GENRES['その他'];
    const cycleLabel = n === 1 ? '毎月' : n === 12 ? '年払い' : `${n}か月ごと`;
    const unit = n === 1 ? '月' : n === 12 ? '年' : `${n}か月`;
    const equivalent = n > 1
        ? `<p class="sub-equivalent">月額換算 ${yen(Math.round(s.amount / n))}</p>`
        : '';
    const category = s.category ? `<span class="tag">${escapeHtml(s.category)}</span>` : '';
    const memo = s.memo ? `<p class="sub-memo">${escapeHtml(s.memo)}</p>` : '';

    return `
      <article class="sub-card" style="--genre-color:${genre.color};--genre-bg:${genre.bg}">
        <header class="sub-card-head">
          <div class="sub-title">
            <div class="sub-name-row">
              ${serviceIconHtml(s.serviceName)}
              <h3 class="sub-name">${escapeHtml(s.serviceName)}</h3>
            </div>
            ${category}
          </div>
          <span class="cycle-badge">${cycleLabel}</span>
        </header>
        <p class="sub-amount">${yen(s.amount)}<span class="unit">/ ${unit}</span></p>
        ${equivalent}
        <div class="due due-${due.level}">
          <span class="due-date">次回更新 ${formatDate(s.nextBillingDate)}</span>
          <span class="due-badge">${due.text}</span>
        </div>
        ${memo}
        <footer class="sub-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${s.id}">編集</button>
          <button type="button" class="btn btn-ghost btn-sm btn-text-danger" data-action="delete" data-id="${s.id}">削除</button>
        </footer>
      </article>`;
  }

  // ---------- 月額の内訳（ドーナツ型） ----------
  const DONUT = { cx: 100, cy: 100, r: 78, stroke: 30 };
  const UNKNOWN_GENRE = 'その他';

  // 1か月あたりの金額（金額 ÷ 支払い間隔の月数）
  function monthlyAmount(s) {
    return s.amount / s.billingMonths;
  }

  function renderDonut() {
    const svg = document.getElementById('donut');
    const legend = document.getElementById('legend');
    const totalEl = document.getElementById('donut-total');

    // ジャンルごとに月額を集計
    const byGenre = {};
    subscriptions.forEach((s) => {
      const key = GENRES[s.category] ? s.category : UNKNOWN_GENRE;
      byGenre[key] = (byGenre[key] || 0) + monthlyAmount(s);
    });

    const entries = Object.entries(byGenre).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, value]) => sum + value, 0);
    totalEl.textContent = yen(Math.round(total));

    // 契約がない場合は、灰色の空の円と案内を表示
    if (total === 0) {
      svg.innerHTML = `<circle cx="${DONUT.cx}" cy="${DONUT.cy}" r="${DONUT.r}" fill="none"
          stroke="#e2e8f0" stroke-width="${DONUT.stroke}"></circle>`;
      legend.innerHTML = '<li class="legend-empty">契約がまだありません</li>';
      return;
    }

    // 円グラフ：ジャンルごとに割合の長さの弧を描く
    const circumference = 2 * Math.PI * DONUT.r;
    let offset = 0;
    svg.innerHTML = entries.map(([genre, value]) => {
      const ratio = value / total;
      const length = circumference * ratio;
      const arc = `<circle cx="${DONUT.cx}" cy="${DONUT.cy}" r="${DONUT.r}" fill="none"
          stroke="${GENRES[genre].color}" stroke-width="${DONUT.stroke}"
          stroke-dasharray="${length} ${circumference - length}"
          stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${DONUT.cx} ${DONUT.cy})"><title>${escapeHtml(genre)}：${Math.round(ratio * 100)}%</title></circle>`;
      offset += length;
      return arc;
    }).join('');

    // 凡例：色・ジャンル名・割合・バー（右側に縦に並べる）
    legend.innerHTML = entries.map(([genre, value]) => {
      const color = GENRES[genre].color;
      const percent = Math.round((value / total) * 100);
      return `<li class="legend-item">` +
          `<div class="legend-top">` +
          `<span class="legend-dot" style="background:${color}"></span>` +
          `<span class="legend-name">${escapeHtml(genre)}</span>` +
          `<span class="legend-percent" style="color:${color}">${percent}%</span>` +
          `</div>` +
          `<div class="legend-bar"><span style="width:${percent}%;background:${color}"></span></div>` +
          `</li>`;
    }).join('');
  }

  // ---------- 一覧 ----------
  function renderList() {
    const q = searchEl.value.trim().toLowerCase();
    const filtered = subscriptions.filter((s) =>
        !q || s.serviceName.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q)
    );

    if (subscriptions.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>まだ登録されたサブスクはありません。<br>最初のサービスを登録してみましょう。</p>
          <a href="form.html" class="btn btn-primary">＋ 新規登録</a>
        </div>`;
      return;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state"><p>「${escapeHtml(searchEl.value)}」に一致するサブスクはありません。</p></div>`;
      return;
    }

    listEl.innerHTML = filtered.map(cardHtml).join('');
  }

  async function load() {
    listEl.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      const [subs, summary] = await Promise.all([
        apiRequest('/api/subscriptions'),
        apiRequest('/api/subscriptions/summary'),
      ]);
      subscriptions = subs;
      renderSummary(summary);
      renderDonut();
      renderList();
    } catch (err) {
      if (err.status !== 401) {
        listEl.innerHTML = '';
        showToast(err.message, 'error');
      }
    }
  }

  searchEl.addEventListener('input', renderList);

  listEl.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = button.dataset.id;
    if (button.dataset.action === 'edit') {
      location.href = `form.html?id=${id}`;
      return;
    }

    if (button.dataset.action === 'delete') {
      pendingDeleteId = id;
      const target = subscriptions.find((s) => String(s.id) === id);
      confirmText.textContent = `「${target ? target.serviceName : ''}」を削除します。この操作は取り消せません。`;
      dialog.showModal();
    }
  });

  dialog.addEventListener('close', async () => {
    if (dialog.returnValue !== 'ok' || pendingDeleteId === null) {
      pendingDeleteId = null;
      return;
    }

    const id = pendingDeleteId;
    pendingDeleteId = null;
    try {
      await apiRequest(`/api/subscriptions/${id}`, { method: 'DELETE' });
      showToast('削除しました');
      await load();
    } catch (err) {
      if (err.status !== 401) showToast(err.message, 'error');
    }
  });

  load();
})();