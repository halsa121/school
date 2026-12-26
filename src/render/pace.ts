/** Theo dõi nhịp hình thật của máy. Máy đuối kéo dài ở lưới mịn thì chuyển hẳn sang lưới thường, đúng như trên màn hình phổ thông. */
const SAMPLES = 90, SLOW = 0.04, PAUSE = 0.4;
export class Pace {
  /** Lưới thường: mỗi đơn vị cảnh một điểm, nhẹ hơn bốn lần. */
  light = false;
  private readonly gaps: number[] = [];

  /** `gap` là số giây giữa hai khung hình vừa rồi. Khựng dài vì đổi thẻ hay mở bảng thì không tính. */
  note(gap: number, fine: boolean): void {
    if (this.light || !fine || gap <= 0 || gap > PAUSE) return;
    this.gaps.push(gap);
    if (this.gaps.length < SAMPLES) return;
    const middle = [...this.gaps].sort((a, b) => a - b)[SAMPLES >> 1] ?? 0;
    this.gaps.length = 0;
    if (middle > SLOW) this.light = true;
  }
}
export const pace = new Pace();
