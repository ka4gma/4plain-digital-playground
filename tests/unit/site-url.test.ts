import { describe, expect, it } from 'vitest';
import { getSiteUrl } from '@/data/site';

const env = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;

describe('getSiteUrl', () => {
  it('sem nenhuma variável: undefined (nada inventado)', () => {
    expect(getSiteUrl(env({}))).toBeUndefined();
  });

  it('NEXT_PUBLIC_SITE_URL manda e vira só a origem', () => {
    expect(getSiteUrl(env({ NEXT_PUBLIC_SITE_URL: 'https://4plain.com.br/qualquer/coisa' }))).toBe('https://4plain.com.br');
  });

  it('na Vercel, sem URL própria, usa o domínio de produção do projeto (sem protocolo)', () => {
    expect(getSiteUrl(env({ VERCEL_PROJECT_PRODUCTION_URL: '4plain.vercel.app' }))).toBe('https://4plain.vercel.app');
  });

  it('URL própria vence o domínio da Vercel', () => {
    expect(getSiteUrl(env({ NEXT_PUBLIC_SITE_URL: 'https://4plain.com.br', VERCEL_PROJECT_PRODUCTION_URL: '4plain.vercel.app' }))).toBe('https://4plain.com.br');
  });

  it('com prefixo (GitHub Pages de projeto): origem + prefixo, sem barra no fim', () => {
    expect(getSiteUrl(env({ NEXT_PUBLIC_SITE_URL: 'https://ka4gma.github.io', NEXT_PUBLIC_BASE_PATH: '/4plain-digital-playground/' }))).toBe('https://ka4gma.github.io/4plain-digital-playground');
  });

  it('valor inválido: undefined', () => {
    expect(getSiteUrl(env({ NEXT_PUBLIC_SITE_URL: 'não é url' }))).toBeUndefined();
  });
});
