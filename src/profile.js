(() => {
  const dialog = document.querySelector('.profile-modal');
  const form = dialog.querySelector('form');
  const status = form.querySelector('[role=status]');
  const button = form.querySelector('[type=submit]');
  document.querySelectorAll('[data-profile]').forEach(trigger => {
    trigger.addEventListener('click', () => dialog.showModal());
  });
  dialog.querySelector('.profile-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (!button.disabled) status.replaceChildren();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const values = Object.fromEntries(new FormData(form));
    values.name = values.name.trim();
    if (!values.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      status.textContent = 'Enter your full name and a valid email address.';
      return;
    }
    status.textContent = 'Preparing your profileâ€¦';
    button.disabled = true;
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify(values), signal: AbortSignal.timeout(150000)
      });
      if (!response.ok) throw new Error();
      status.textContent = 'Downloading 63 MB. Keep this page open.';
      const file = await response.blob();
      if (!file.size || file.size !== Number(response.headers.get('X-Profile-Bytes'))) throw new Error();
      status.textContent = 'Confirming your download…';
      const notice = await fetch('https://formsubmit.co/ajax/manoeuvreinfra@gmail.com', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone.trim() || 'Not provided',
          message: values.name + ' downloaded the Manoeuvre Infra company profile (PowerPoint) in their browser.',
          _subject: 'Manoeuvre Infra website: Company profile download',
          _replyto: values.email,
          _template: 'table',
          _url: location.origin + location.pathname,
          _honey: values.website
        })
      });
      const result = await notice.json();
      if (!notice.ok || ![true, 'true'].includes(result?.success)) throw new Error();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'Manoeuvre-Infra-Profile.pptx';
      link.textContent = 'Save PowerPoint again';
      status.replaceChildren('Your profile is ready. ', link);
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(link.href);
        link.remove();
      }, 300000);
      form.reset();
    } catch {
      status.textContent = 'Download unavailable. Please retry or email manoeuvreinfra@gmail.com.';
    } finally {
      button.disabled = false;
      if (dialog.open) status.focus();
    }
  });
})();
