export function calculateSaleTotal(items, platformFeePercent = 0) {
  const subtotal = items.reduce((acc, item) => {
    const qty = Number(item.quantity ?? item.qty ?? 0)
    const price = Number(item.unit_price ?? item.price ?? 0)
    const discount = Number(item.discount || 0)
    return acc + Math.max(0, (price * qty) - discount)
  }, 0)
  const feeAmount = Math.round(subtotal * (platformFeePercent / 100))
  const netReceived = subtotal - feeAmount
  return { subtotal, feeAmount, netReceived }
}

export function calculatePaymentSettlement(totalAmount, amountPaid, existingDeposit = 0) {
  let depositUsed = 0
  let needed = totalAmount

  if (existingDeposit > 0) {
    depositUsed = Math.min(existingDeposit, needed)
    needed -= depositUsed
  }

  const change = amountPaid - needed
  const isOverpaid = change > 0
  const overpaidAmount = isOverpaid ? change : 0
  const isPaid = change >= 0

  return { depositUsed, neededAfterDeposit: needed, isPaid, isOverpaid, overpaidAmount }
}

export function calculateReturnRefund(returnItems, shippingCost = 0) {
  const productRefund = returnItems.reduce((acc, item) => {
    const qty = Number(item.quantity || 0)
    const price = Number(item.unit_price || 0)
    return acc + (price * qty)
  }, 0)
  const shipping = Math.max(0, Number(shippingCost) || 0)
  const totalRefund = productRefund + shipping
  return { productRefund, shippingCost: shipping, totalRefund }
}

export function calculateStockDelta(currentStock, quantityChange, type) {
  if (type === 'out') {
    if (currentStock < quantityChange) {
      throw new Error(`Insufficient stock. Current: ${currentStock}, Requested: ${quantityChange}`)
    }
    return currentStock - quantityChange
  }
  return currentStock + quantityChange
}
