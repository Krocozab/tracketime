/**
 * Small ID generator that works in Hermes without native crypto.
 * Uniqueness is good enough for local, single-device storage.
 */
export function createId(): string {
  const random = () => Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${random()}${random()}`;
}
