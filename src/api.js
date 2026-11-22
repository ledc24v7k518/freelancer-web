// Lớp gọi API Laravel: tự gắn token, đọc JSON, ném ApiError khi lỗi.
const BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'fc_token'

export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message)
    this.status = status
    this.data = data
    this.code = data.code || null
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* bỏ qua */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* bỏ qua */ } },
}

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(BASE + path)
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
  })

  const headers = { Accept: 'application/json' }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Hãy kiểm tra API đã chạy chưa (php artisan serve).', 0)
  }

  let data = {}
  try { data = await res.json() } catch { /* phản hồi không có thân JSON */ }

  if (!res.ok) {
    // 401 ở các API khác ngoài đăng nhập nghĩa là phiên đã hết hạn.
    if (res.status === 401 && token && !path.startsWith('/api/auth/login')) onUnauthorized()
    throw new ApiError(data.message || `Có lỗi xảy ra (mã ${res.status})`, res.status, data)
  }
  return data
}
