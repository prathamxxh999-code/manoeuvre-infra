import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';

export default async function profile(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }
  if (req.headers['sec-fetch-site'] === 'cross-site' ||
      !req.headers['content-type']?.startsWith('application/json')) return res.status(403).end();

  const {name, email, phone = '', website} = req.body || {};
  if (website || typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof phone !== 'string' || phone.length > 40) return res.status(400).end();

  const file = path.join(process.cwd(), 'profile', 'Manoeuvre-Infra-Profile.pptx');
  const {size} = await stat(file);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  res.setHeader('Content-Disposition', 'attachment; filename="Manoeuvre-Infra-Profile.pptx"');
  res.setHeader('X-Profile-Bytes', String(size));
  await pipeline(createReadStream(file), res);
}
