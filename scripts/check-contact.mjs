// Valida os canais de contato (docs/01 §7). Uso: `npm run check:contact` antes de publicar. Sai com código 1 sem nenhum canal válido.
// Lê process.env e, se existirem, .env.production.local, .env.local e .env (sem sobrescrever o que já está no ambiente).
import { existsSync, readFileSync } from 'node:fs';
import { getContactChannels } from '../src/data/contact.ts';

for (const file of ['.env.production.local', '.env.local', '.env']) {
  if (!existsSync(file)) continue;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*(?:#.*)?$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const env = {
  NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  NEXT_PUBLIC_WHATSAPP_MESSAGE: process.env.NEXT_PUBLIC_WHATSAPP_MESSAGE,
  NEXT_PUBLIC_CONTACT_EMAIL: process.env.NEXT_PUBLIC_CONTACT_EMAIL,
  NEXT_PUBLIC_INSTAGRAM_HANDLE: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE,
};
const channels = getContactChannels(env);
if (channels.length === 0) {
  console.error('check-contact: nenhum canal de contato válido. Configure NEXT_PUBLIC_WHATSAPP_NUMBER (10 a 15 dígitos), NEXT_PUBLIC_CONTACT_EMAIL ou NEXT_PUBLIC_INSTAGRAM_HANDLE (veja .env.example).');
  process.exit(1);
}
console.log(`check-contact: ${channels.length} canal(is) válido(s): ${channels.map((c) => c.id).join(', ')}.`);
