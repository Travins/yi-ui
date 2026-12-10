const integerFormat = new Intl.NumberFormat("zh-CN")

/** 只在显示边界切出小数位，避免大额订单除以 100 时丢分。 */
function decimal(cents: number) {
  const digits = String(cents).padStart(3, "0")
  return digits.slice(0, -2) + "." + digits.slice(-2)
}
function money(cents: number) {
  const [yuan, fen] = decimal(cents).split(".")
  return "¥" + integerFormat.format(Number(yuan)) + "." + fen
}
function parseCents(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  const [yuan, fen = ""] = value.split(".")
  const cents = Number(yuan + fen.padEnd(2, "0"))
  return Number.isSafeInteger(cents) ? cents : null
}
/** 待付款、已取消：还没有实付金额 */
function isUnpaidStatus(status: string) {
  return status === "unpaid" || status === "cancelled"
}
export { decimal, isUnpaidStatus, money, parseCents }
