(function () {
  if (!requireAuth()) return;

  const form = document.getElementById('sub-form');
  const errorEl = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');
  const titleEl = document.getElementById('form-title');
  const categoryEl = document.getElementById('category');

  const id = new URLSearchParams(location.search).get('id');
  const isEdit = Boolean(id);

  if (isEdit) {
    titleEl.textContent = 'サブスクを編集';
    submitBtn.textContent = '更新する';
    document.title = '編集 | サブスク管理';
    loadSubscription();
  }

  async function loadSubscription() {
    setFormDisabled(true);
    try {
      const s = await apiRequest(`/api/subscriptions/${id}`);
      fill(s);
      setFormDisabled(false);
    } catch (err) {
      if (err.status !== 401) {
        showError(errorEl, err.message);
      }
    }
  }

  function fill(s) {
    document.getElementById('serviceName').value = s.serviceName;
    document.getElementById('amount').value = s.amount;
    document.getElementById('nextBillingDate').value = s.nextBillingDate;
    document.getElementById('memo').value = s.memo || '';
    form.querySelector(`input[name="billingCycle"][value="${s.billingCycle}"]`).checked = true;

    // 既存の選択肢にないカテゴリでも表示できるように追加
    if (s.category && ![...categoryEl.options].some((o) => o.value === s.category)) {
      categoryEl.add(new Option(s.category, s.category));
    }
    categoryEl.value = s.category || '';
  }

  function setFormDisabled(disabled) {
    form.querySelectorAll('input, select, textarea, button').forEach((el) => {
      el.disabled = disabled;
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(errorEl);

    if (!form.reportValidity()) return;

    const body = {
      serviceName: document.getElementById('serviceName').value.trim(),
      amount: Number(document.getElementById('amount').value),
      billingCycle: form.querySelector('input[name="billingCycle"]:checked').value,
      nextBillingDate: document.getElementById('nextBillingDate').value,
      category: categoryEl.value || null,
      memo: document.getElementById('memo').value.trim() || null,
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
