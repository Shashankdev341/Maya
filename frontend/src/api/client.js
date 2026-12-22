const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const data = await response.json()
      if (data?.detail) {
        detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail)
      }
    } catch {
      // Keep fallback message
    }
    throw new Error(detail)
  }

  return response.json()
}

export function analyzeEmail({ subject, sender, content }) {
  return request('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ subject, sender, content }),
  })
}

export function fetchDashboardStats() {
  return request('/api/dashboard/stats')
}

export function fetchAnalyses({ search = '', classification = '', dateFilter = 'all' } = {}) {
  const params = new URLSearchParams()
  if (search.trim()) params.set('search', search.trim())
  if (classification && classification !== 'ALL') params.set('classification', classification)
  if (dateFilter && dateFilter !== 'all') params.set('date_filter', dateFilter)
  const qs = params.toString()
  return request(`/api/analyses${qs ? `?${qs}` : ''}`)
}

export function fetchAnalysisDetail(id) {
  return request(`/api/analyses/${id}`)
}

export function deleteAnalysis(id) {
  return request(`/api/analyses/${id}`, { method: 'DELETE' })
}
