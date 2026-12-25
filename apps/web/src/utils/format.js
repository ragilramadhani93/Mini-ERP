export function formatNumber(num) {
  return num ? Number(num).toLocaleString('id-ID') : '0'
}

export function formatDate(date, withTime = true) {
  if (!date) return '-'
  const opts = { day: '2-digit', month: 'short', year: 'numeric' }
  if (withTime) {
    opts.hour = '2-digit'
    opts.minute = '2-digit'
  }
  return new Date(date).toLocaleDateString('id-ID', opts)
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
