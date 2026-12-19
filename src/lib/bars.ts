// Поділки смужки за місцем значення серед усіх: однакові значення дають однакову смужку, різні — різну.
// Якщо різних значень більше, ніж поділок, смужку ділять найближчі одне до одного сусідні значення.
// Шкала від кореня чи від максимуму тут не годиться: темп 3/с і 4/с обидва округлювались до 4 поділок.
// Спільна для арсеналу на головній і статей зброї у вікі.
export function rankScale<T>(items: readonly T[], f: (x: T) => number, lessIsBetter = false) {
  const groups = [...new Set(items.map(f))].sort((a, b) => (lessIsBetter ? b - a : a - b)).map((v) => [v]);
  const gap = (i: number) => {
    const a = groups[i][groups[i].length - 1];
    const b = groups[i + 1][0];
    return Math.max(a, b) / Math.min(a, b);
  };
  while (groups.length > 10) {
    let k = 0;
    for (let i = 1; i < groups.length - 1; i++) if (gap(i) < gap(k)) k = i;
    groups.splice(k, 2, [...groups[k], ...groups[k + 1]]);
  }
  return (x: T) =>
    groups.length < 2 ? 10 : Math.round(1 + (groups.findIndex((g) => g.includes(f(x))) * 9) / (groups.length - 1));
}
