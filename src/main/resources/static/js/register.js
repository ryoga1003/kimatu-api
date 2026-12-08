(function () {
  if (Auth.getToken()) {
    location.replace('index.html');
    return;
  }

  const form = document.getElementById('register-form');
  const errorEl = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(errorEl);

    if (!form.reportValidity()) return;

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('password-confirm').value;

    if (password !== confirm) {
      showError(errorEl, 'パスワードが一致しません。');
      return;
    }

    setLoading(submitBtn, true);
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { username, password },
        auth: false,
      });
      Auth.save(data.token, username);
      sessionStorage.setItem('flash', 'アカウントを作成しました。ようこそ！');
      location.replace('index.html');
    } catch (err) {
      showError(errorEl, err.message);
      setLoading(submitBtn, false);
    }
  });
})();
