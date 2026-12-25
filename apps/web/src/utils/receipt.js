import { escapeHtml, formatDate, formatNumber } from './format.js'

const MARKETPLACE_NAMES = {
  shopee: 'Shopee',
  tiktok: 'TikTok Shop',
  tokopedia: 'Tokopedia',
  lazada: 'Lazada'
}

export function printSaleReceipt(sale, paymentLabel) {
  const items = sale.sale_items || []
  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding:8px 12px;border:1px solid #e2e8f0">${escapeHtml(item.products?.name || '-')}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center">${item.quantity}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right">Rp ${formatNumber(item.unit_price)}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right">${item.discount > 0 ? `Rp ${formatNumber(item.discount)}` : '-'}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:right">Rp ${formatNumber((item.quantity * item.unit_price) - (item.discount || 0))}</td>
    </tr>
  `).join('')

  const totalReceived = sale.total_received ?? (sale.total_amount - (sale.platform_fee || 0))
  const win = window.open('', '_blank')
  if (!win) {
    alert('Popup diblokir browser. Izinkan popup untuk mencetak invoice.')
    return
  }

  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Cetak Invoice - ${escapeHtml(sale.invoice_number)}</title>
      <style>
        body { font-family: 'Courier New', monospace; padding: 40px; color: #0f172a; }
        .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #7A3B58; }
        .header h1 { font-size: 24px; margin: 0; color: #7A3B58; }
        .header p { margin: 4px 0 0; color: #64748b; font-size: 12px; }
        .info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; }
        .info .label { color: #64748b; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
        th { background: #7A3B58; color: white; padding: 10px 12px; text-align: left; font-size: 12px; }
        td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; }
        .total-section { text-align: right; padding-top: 15px; border-top: 2px solid #0f172a; }
        .total-section .total { font-size: 20px; font-weight: bold; color: #16a34a; }
        .footer { text-align: center; margin-top: 30px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>
      <div class="header"><h1>Jenna Shop</h1><p>Invoice Penjualan</p></div>
      <div class="info">
        <div>
          <p><span class="label">Invoice:</span> ${escapeHtml(sale.invoice_number)}</p>
          <p><span class="label">Tanggal:</span> ${formatDate(sale.created_at)}</p>
          ${sale.marketplace ? `<p><span class="label">Marketplace:</span> ${escapeHtml(MARKETPLACE_NAMES[sale.marketplace] || sale.marketplace)}</p>` : ''}
        </div>
        <div style="text-align:right">
          <p><span class="label">Pelanggan:</span> ${escapeHtml(sale.customer_name || '-')}</p>
          <p><span class="label">Kasir:</span> ${escapeHtml(sale.created_by_user?.full_name || '-')}</p>
          <p><span class="label">Status:</span> ${sale.status === 'completed' ? 'Lunas' : 'Belum Lunas'}</p>
          <p><span class="label">Pembayaran:</span> ${escapeHtml(paymentLabel)}</p>
        </div>
      </div>
      <table>
        <thead><tr><th>Produk</th><th style="text-align:center">Qty</th><th style="text-align:right">Harga</th><th style="text-align:right">Diskon</th><th style="text-align:right">Subtotal</th></tr></thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <div class="total-section">
        <p style="margin:0 0 5px;color:#64748b;font-size:13px">Total Penjualan: Rp ${formatNumber(sale.total_amount)}</p>
        ${sale.platform_fee > 0 ? `<p style="margin:0 0 5px;color:#ef4444;font-size:13px">Potongan Platform: - Rp ${formatNumber(sale.platform_fee)}</p>` : ''}
        <p class="total">Diterima: Rp ${formatNumber(totalReceived)}</p>
      </div>
      <div class="footer">Terima kasih atas kunjungan Anda<br>Dicetak: ${new Date().toLocaleString('id-ID')}</div>
      <script>window.print()</script>
    </body>
    </html>
  `)
  win.document.close()
}
