import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnquiry, sendEnquiry } from '../src/contact.js';

const enquiry = { name: 'Website test', email: 'test@example.com', phone: '', enquiry: 'Project enquiry', message: 'A test project enquiry.', _honey: '' };

test('requires valid contact fields and rejects spam before delivery', async () => {
  for (const [key, value] of [['name', ' '], ['email', 'not-an-email'], ['message', ''], ['message', 'x'.repeat(5001)], ['enquiry', 'injected subject\r\nBcc: other@example.com'], ['_honey', 'bot']]) {
    let sent = false;
    assert.ok(validateEnquiry({ ...enquiry, [key]: value }).error);
    await assert.rejects(sendEnquiry({ ...enquiry, [key]: value }, { fetchImpl: async () => { sent = true; } }));
    assert.equal(sent, false);
  }
});

test('routes to the fixed inbox and sets reply-to to the enquirer', async () => {
  await sendEnquiry({ ...enquiry, email: ' visitor@example.com ', recipient: 'other@example.com' }, {
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://formsubmit.co/ajax/Manoeuvreinfra258@gmail.com');
      assert.equal(options.method, 'POST');
      const payload = JSON.parse(options.body);
      assert.equal(payload._replyto, 'visitor@example.com');
      assert.equal(payload.message, enquiry.message);
      assert.equal(payload.phone, 'Not provided');
      assert.equal(payload._subject, 'Manoeuvre Infra website: Project enquiry');
      assert.equal(payload.recipient, undefined);
      return { ok: true, json: async () => ({ success: 'true' }) };
    },
  });
});

test('does not report success on an HTTP failure, service rejection or invalid response', async () => {
  for (const response of [
    { ok: false, json: async () => ({ success: true }) },
    { ok: true, json: async () => ({ success: false }) },
    { ok: true, json: async () => ({ success: 'false' }) },
    { ok: true, json: async () => ({}) },
    { ok: true, json: async () => { throw new SyntaxError('Not JSON'); } },
  ]) await assert.rejects(sendEnquiry(enquiry, { fetchImpl: async () => response }));
});

test('aborts stalled requests so the form can be retried', async () => {
  await assert.rejects(sendEnquiry(enquiry, {
    timeoutMs: 10,
    fetchImpl: (_, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new DOMException('Timed out', 'AbortError')), { once: true });
    }),
  }), { name: 'AbortError' });
});
