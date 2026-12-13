/** На входе уже местный день администрации. UTC нужен для арифметики без сдвига в браузере. */
export function monthGrid(month: string) {
  const first = new Date(month + "-01T00:00:00Z");
  const offset = (first.getUTCDay() + 6) % 7;
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const size = Math.ceil((offset + end.getUTCDate()) / 7) * 7;
  return Array.from({ length: size }, (_, index) => {
    const date = new Date(first);
    date.setUTCDate(1 - offset + index);
    return date.toISOString().slice(0, 10);
  });
}

export function shiftMonth(month: string, by: number) {
  const first = new Date(month + "-01T00:00:00Z");
  first.setUTCMonth(first.getUTCMonth() + by);
  return first.toISOString().slice(0, 7);
}
