const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** `180.000.000 đ` */
export function formatVND(amount: number): string {
  const sign = amount < 0 ? '−' : '';
  return `${sign}${vnd.format(Math.abs(Math.round(amount)))} đ`;
}

export function formatSignedVND(amount: number): string {
  return amount > 0 ? `+${formatVND(amount)}` : formatVND(amount);
}

/** `3,25 tr` cho những chỗ hẹp. */
export function formatMillions(amount: number): string {
  const value = Math.abs(amount) / 1_000_000;
  const text = value.toLocaleString('vi-VN', { maximumFractionDigits: value >= 100 ? 0 : 2 });
  return `${amount < 0 ? '−' : ''}${text} tr`;
}

/** `180 tr` hoặc `1,2 tỷ`, dùng trên thanh chỉ số. */
export function shortMoney(amount: number): string {
  const big = Math.abs(amount) >= 1_000_000_000, value = Math.abs(amount) / (big ? 1_000_000_000 : 1_000_000);
  return `${amount < 0 ? '−' : ''}${value.toLocaleString('vi-VN', { maximumFractionDigits: big ? (value >= 100 ? 1 : 2) : value >= 10 ? 0 : 1 })} ${big ? 'tỷ' : 'tr'}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
