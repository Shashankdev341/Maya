const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

function formatApiError(data, fallback) {
  const detail = data?.detail
  if (!detail) return fallback
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        const loc = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : ''
        return loc ? `${loc}: ${item.msg}` : item.msg || String(item)
      })
      .join(' · ')
  }
  return fallback
}

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    if (isJson) {
      try {
        const data = await response.json()
        detail = formatApiError(data, detail)
      } catch {
        // Keep fallback
      }
    }
    throw new Error(detail)
  }

  if (!isJson) {
    throw new Error('Unexpected non-JSON response from API. Verify the backend service is reachable.')
  }

  return response.json()
}

export function analyzeEmail({ subject, sender, content }, signal) {
  return request('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ subject, sender, content }),
    signal,
  })
}

export function analyzeMultimodal(payload, signal) {
  return request('/api/analyze/multimodal', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  })
}

export function analyzeEml(file, { url = '', htmlContent = '' } = {}, signal) {
  const form = new FormData()
  form.append('file', file)
  if (url.trim()) form.append('url', url.trim())
  if (htmlContent.trim()) form.append('html_content', htmlContent.trim())
  return request('/api/analyze/eml', {
    method: 'POST',
    body: form,
    signal,
  })
}

export function analyzeScreenshot(file, { subject = '', sender = '', url = '' } = {}, signal) {
  const form = new FormData()
  form.append('file', file)
  if (subject.trim()) form.append('subject', subject.trim())
  if (sender.trim()) form.append('sender', sender.trim())
  if (url.trim()) form.append('url', url.trim())
  return request('/api/analyze/screenshot', {
    method: 'POST',
    body: form,
    signal,
  })
}

export function fetchDashboardStats(signal) {
  return request('/api/dashboard/stats', { signal })
}

export function fetchAnalyses({ search = '', classification = '', dateFilter = 'all' } = {}, signal) {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  if (classification && classification !== 'ALL') params.set('classification', classification)
  if (dateFilter && dateFilter !== 'all') params.set('date_filter', dateFilter)
  const qs = params.toString()
  return request(`/api/analyses${qs ? `?${qs}` : ''}`, { signal })
}

export function fetchAnalysisDetail(id, signal) {
  return request(`/api/analyses/${id}`, { signal })
}

export function deleteAnalysis(id) {
  return request(`/api/analyses/${id}`, { method: 'DELETE' })
}
