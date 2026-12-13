// Режим «ничего не сохранять»: обычная разработка на локальном диске.
export function createNoneStore() {
  return {
    mode: 'none',
    async downloadTo() {
      return { ok: true, downloaded: false };
    },
    async uploadFrom() {
      return { ok: true };
    },
    async health() {
      return 'disabled';
    },
  };
}
