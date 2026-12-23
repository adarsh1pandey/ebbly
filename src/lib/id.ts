let counter = 0;
/** Small unique id without native crypto, safe offline and in tests. */
export function makeId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
