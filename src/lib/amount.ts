/** 金額欄の文字を数値にする。全角数字やカンマも受け付け、数字がなければ null。 */
export function parseAmount(text: string): number | null {
  const digits = text.normalize('NFKC').replace(/\D/g, '').slice(0, 12)
  return digits ? Number(digits) : null
}
