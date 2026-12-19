/** Нормалізація тексту для пошуку: регістр, апострофи, дефіси, діакритика (й → и, ї → і, ё → е), ґ → г. Працює і на збірці, і в браузері. */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/ґ/g, 'г')
    .replace(/[’'ʼ`´]/g, '')
    .replace(/[‐‑‒–—−-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Те саме без пробілів і розділових знаків: «ak 47» і «ak47» збігаються. */
export function squash(input: string): string {
  return normalize(input).replace(/[^\p{L}\p{N}]+/gu, '');
}
