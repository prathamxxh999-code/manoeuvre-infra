const endpoint = 'https://formsubmit.co/ajax/Manoeuvreinfra258@gmail.com';
const enquiryTypes = new Set(['Project enquiry', 'Partnership', 'General enquiry']);

export function validateEnquiry(values) {
  const fields = Object.fromEntries(['name', 'email', 'phone', 'enquiry', 'message', '_honey'].map(key => [key, String(values[key] ?? '').trim()]));
  if (fields._honey) return { error: 'Please refresh the page and try again.', field: 'name' };
  if (!fields.name || fields.name.length > 100) return { error: 'Please enter your name (up to 100 characters).', field: 'name' };
  if (fields.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: 'Please enter a valid email address.', field: 'email' };
  if (fields.phone.length > 40) return { error: 'Please check your phone number.', field: 'phone' };
  if (!fields.message || fields.message.length > 5000) return { error: 'Please enter your message (up to 5,000 characters).', field: 'message' };
  if (!enquiryTypes.has(fields.enquiry)) return { error: 'Please select an enquiry type.', field: 'enquiry' };
  return { fields };
}

export async function sendEnquiry(values, { fetchImpl = fetch, pageUrl = 'https://manoeuvre-infra.vercel.app/contact/', timeoutMs = 20000 } = {}) {
  const validation = validateEnquiry(values);
  if (validation.error) throw new Error(validation.error);
  const fields = validation.fields;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'omit',
      signal: controller.signal,
      body: JSON.stringify({
        name: fields.name,
        email: fields.email,
        phone: fields.phone || 'Not provided',
        enquiry: fields.enquiry,
        message: fields.message,
        _replyto: fields.email,
        _subject: `Manoeuvre Infra website: ${fields.enquiry}`,
        _template: 'table',
        _honey: fields._honey,
        _url: pageUrl,
      }),
    });
    const result = await response.json();
    if (!response.ok || ![true, 'true'].includes(result?.success)) throw new Error('The email service did not accept the enquiry.');
    return result;
  } finally {
    clearTimeout(timer);
  }
}

export function attachContactForm(form) {
  const status = form.querySelector('#form-status');
  const submit = form.querySelector('button[type="submit"]');
  const buttonLabel = submit.querySelector('span');
  let sending = false;
  const showStatus = (text, state) => {
    status.textContent = text;
    status.dataset.state = state;
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const values = Object.fromEntries(new FormData(form));
    const validation = validateEnquiry(values);
    form.querySelectorAll('[aria-invalid]').forEach(field => field.removeAttribute('aria-invalid'));
    if (validation.error) {
      showStatus(validation.error, 'error');
      const field = form.elements.namedItem(validation.field);
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    sending = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    buttonLabel.textContent = 'Sending…';
    showStatus('Sending your enquiry…', 'sending');
    try {
      await sendEnquiry(values, { pageUrl: location.origin + location.pathname });
      form.reset();
      showStatus('Thank you. Your enquiry has been submitted to Manoeuvre Infra. Our team will get back to you.', 'success');
      status.focus({ preventScroll: true });
    } catch (error) {
      showStatus(error?.name === 'AbortError'
        ? 'We couldn’t confirm your submission because the request timed out. Your details are still here. Please try again, or email Manoeuvreinfra258@gmail.com.'
        : 'We couldn’t send your enquiry. Your details are still here. Please try again, or email Manoeuvreinfra258@gmail.com.', 'error');
    } finally {
      sending = false;
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      buttonLabel.textContent = 'Send enquiry';
    }
  });
  // Native validation and ordinary POST still work if this module cannot load.
  form.noValidate = true;
}

if (typeof document !== 'undefined') {
  const form = document.getElementById('contact-form');
  if (form) attachContactForm(form);
}
