/** Phân số cố định trong [0, 1) suy ra từ một mã; cùng mã luôn cho cùng kết quả. */
export function hashId(id: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
