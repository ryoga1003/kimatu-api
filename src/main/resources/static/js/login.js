(function () {
  if (Auth.getToken()) {
    location.replace('index.html');
    return;
  }

  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('form-error');
  const submitBtn = document.getElementById('submit-btn');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(errorEl);

    if (!form.reportValidity()) return;

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    setLoading(submitBtn, true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { username, password },
        auth: false,
      });
      Auth.save(data.token, username);
      location.replace('index.html');
    } catch (err) {
      showError(errorEl, err.message);
      setLoading(submitBtn, false);
    }
  });
})();
