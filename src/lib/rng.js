// Небольшой seeded PRNG: одинаковый seed — одинаковая последовательность.
// Нужен, чтобы «Ещё вариант» гарантированно отличался от предыдущего и чтобы
// генерацию можно было воспроизвести при отладке.
export function createRng(seed = Math.floor(Math.random() * 2 ** 32)) {
  let state = seed >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function pickMany(rng, list, count) {
  const pool = [...list];
  const result = [];
  while (result.length < count && pool.length > 0) {
    const index = Math.floor(rng() * pool.length);
    result.push(pool.splice(index, 1)[0]);
  }
  return result;
}

export function chance(rng, probability) {
  return rng() < probability;
}
