export const money = (v) => (v === null || v === undefined ? '' : new Intl.NumberFormat('vi-VN').format(v) + ' đ')
export const dateVN = (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '')
