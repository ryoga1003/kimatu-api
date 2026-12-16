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

  function renderSummary(summary) {
    document.getElementById('stat-monthly').textContent = yen(summary.monthlyTotal);
    document.getElementById('stat-yearly').textContent = yen(summary.yearlyTotal);
    document.getElementById('stat-count').textContent = `${summary.count} 件`;
  }

  function cardHtml(s) {
    const due = dueInfo(s.nextBillingDate);
    const n = s.billingMonths;
    const cycleLabel = n === 1 ? '毎月' : n === 12 ? '年払い' : `${n}か月ごと`;
    const unit = n === 1 ? '月' : n === 12 ? '年' : `${n}か月`;
    const equivalent = n > 1
        ? `<p class="sub-equivalent">月額換算 ${yen(Math.round(s.amount / n))}</p>`
        : '';
    const category = s.category ? `<span class="tag">${escapeHtml(s.category)}</span>` : '';
    const memo = s.memo ? `<p class="sub-memo">${escapeHtml(s.memo)}</p>` : '';

    return `
      <article class="sub-card">
        <header class="sub-card-head">
          <div>
            <h3 class="sub-name">${escapeHtml(s.serviceName)}</h3>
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
