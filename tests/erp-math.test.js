import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateSaleTotal,
  calculatePaymentSettlement,
  calculateReturnRefund,
  calculateStockDelta
} from '../apps/web/src/utils/erpMath.js'
import { escapeHtml, formatNumber } from '../apps/web/src/utils/format.js'

test('calculateSaleTotal computes subtotal, platform fees, and net received correctly', () => {
  const items = [
    { unit_price: 100000, quantity: 2, discount: 10000 }, // 190,000
    { unit_price: 50000, quantity: 1, discount: 0 }        // 50,000
  ]
  const result = calculateSaleTotal(items, 5) // 5% fee
  assert.equal(result.subtotal, 240000)
  assert.equal(result.feeAmount, 12000)
  assert.equal(result.netReceived, 228000)
})

test('calculatePaymentSettlement handles deposit deduction and overpayment to credit', () => {
  const result = calculatePaymentSettlement(100000, 80000, 30000)
  assert.equal(result.depositUsed, 30000)
  assert.equal(result.neededAfterDeposit, 70000)
  assert.equal(result.isPaid, true)
  assert.equal(result.isOverpaid, true)
  assert.equal(result.overpaidAmount, 10000)
})

test('calculateReturnRefund sums product refund and return shipping', () => {
  const returnItems = [
    { unit_price: 150000, quantity: 2 } // 300,000
  ]
  const result = calculateReturnRefund(returnItems, 25000)
  assert.equal(result.productRefund, 300000)
  assert.equal(result.shippingCost, 25000)
  assert.equal(result.totalRefund, 325000)
})

test('calculateStockDelta applies deductions and guards negative inventory', () => {
  assert.equal(calculateStockDelta(50, 15, 'out'), 35)
  assert.equal(calculateStockDelta(50, 20, 'in'), 70)
  assert.throws(() => calculateStockDelta(10, 15, 'out'), /Insufficient stock/)
})

test('escapeHtml neutralizes HTML and script injection', () => {
  assert.equal(
    escapeHtml('<img src=x onerror="alert(1)">'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
  )
  assert.equal(escapeHtml(null), '')
  assert.equal(formatNumber(0), '0')
})
