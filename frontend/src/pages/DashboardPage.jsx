import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  Inbox,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react'
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  deleteAnalysis,
  fetchAnalyses,
  fetchAnalysisDetail,
  fetchDashboardStats,
} from '../api/client.js'
import AppSidebar from '../components/AppSidebar.jsx'
import BrandWatermark from '../components/BrandWatermark.jsx'
import VerdictBadge from '../components/VerdictBadge.jsx'
import AnalysisDetailModal from '../components/AnalysisDetailModal.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

export default function DashboardPage() {
  const { isDark } = useTheme()
  const pieColors = {
    Phishing: isDark ? '#E5324E' : '#C00425',
    Legitimate: isDark ? '#2EA36E' : '#1D6B48',
    Suspicious: isDark ? '#E08E36' : '#B56A1E',
  }
  const chartGrid = isDark ? '#2A2A2A' : '#D9D9D9'
  const chartAxis = isDark ? '#3A3A3A' : '#C4C4C4'
  const chartTick = isDark ? '#A3A3A3' : '#525252'
  const chartBg = isDark ? '#161616' : '#FFFFFF'
  const chartInk = isDark ? '#F2F2F2' : '#0D0D0D'
  const [stats, setStats] = useState(null)
  const [records, setRecords] = useState([])
  const [search, setSearch] = useState('')
  const [classification, setClassification] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [filtering, setFiltering] = useState(false)
  const [error, setError] = useState('')
  const [selectedDetail, setSelectedDetail] = useState(null)
  const [detailLoadingId, setDetailLoadingId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const hasMountedRef = useRef(false)

  const refreshStats = useCallback(async (signal) => {
    const statsRes = await fetchDashboardStats(signal)
    setStats(statsRes)
    return statsRes
  }, [])

  // Initial load: fetch stats + analyses exactly once (no duplicate mount call)
  useEffect(() => {
    const controller = new AbortController()
    ;(async () => {
      setError('')
      try {
        const [statsRes, listRes] = await Promise.all([
          fetchDashboardStats(controller.signal),
          fetchAnalyses({ search: '', classification: 'ALL', dateFilter: 'all' }, controller.signal),
        ])
        setStats(statsRes)
        setRecords(listRes)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(
            err.message ||
              'Unable to load dashboard telemetry. Please verify the backend service is available.'
          )
        }
      } finally {
        setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [])

  // Debounced filter/search updates with AbortController (skips initial mount)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      return undefined
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setFiltering(true)
      setError('')
      try {
        const listRes = await fetchAnalyses(
          { search, classification, dateFilter },
          controller.signal
        )
        setRecords(listRes)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Could not refresh analysis records.')
        }
      } finally {
        setFiltering(false)
      }
    }, 220)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, classification, dateFilter])

  const handleViewDetails = async (id) => {
    setDetailLoadingId(id)
    setError('')
    try {
      const detail = await fetchAnalysisDetail(id)
      setSelectedDetail(detail)
    } catch (err) {
      setError(err.message || 'Could not load analysis details.')
    } finally {
      setDetailLoadingId(null)
    }
  }

  const handleConfirmDelete = async (id) => {
    setDeletingId(id)
    setError('')
    try {
      await deleteAnalysis(id)
      setConfirmDeleteId(null)
      const [, listRes] = await Promise.all([
        refreshStats(),
        fetchAnalyses({ search, classification, dateFilter }),
      ])
      setRecords(listRes)
    } catch (err) {
      setError(err.message || 'Could not delete record.')
    } finally {
      setDeletingId(null)
    }
  }

  const total = stats?.total_analyzed ?? 0
  const pieData = stats
    ? [
        { name: 'Phishing', value: stats.phishing_count },
        { name: 'Legitimate', value: stats.legitimate_count },
        { name: 'Suspicious', value: stats.suspicious_count },
      ].filter((d) => d.value > 0)
    : []

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--bg)] md:flex-row">
      <BrandWatermark offsetForSidebar />
      <AppSidebar />

      <main className="relative z-10 min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end sm:gap-4 sm:pb-6">
            <div>
              <h1 className="text-2xl font-bold text-[var(--ink)] sm:text-3xl">Security Overview</h1>
              <p className="mt-1.5 text-sm text-[var(--ink-soft)] sm:mt-2">
                Monitor your phishing detection activity and email security insights.
              </p>
            </div>
            {stats && (
              <div className="text-xs text-[var(--ink-muted)]">
                Storage: <strong className="text-[var(--ink)]">{stats.database_backend}</strong>
                {stats.model_backend && (
                  <>
                    {' '}
                    &middot; Model: <strong className="text-[var(--ink)]">{stats.model_backend}</strong>
                  </>
                )}
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-sm border border-[#C00425]/40 bg-[#C00425]/10 px-4 py-3 text-sm text-[var(--brand-text)]"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}

          {loading ? (
            <div className="mt-10 flex items-center justify-center py-20 text-sm text-[var(--ink-muted)]">
              <Loader2 size={20} className="mr-2 animate-spin text-[var(--brand)]" />
              Loading dashboard data...
            </div>
          ) : !stats ? (
            <div className="mt-8 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-12 text-center">
              <p className="font-[Manrope] text-base font-bold text-[var(--ink)]">
                Dashboard data unavailable
              </p>
              <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                Unable to retrieve stored security metrics right now.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 inline-flex items-center rounded-md bg-[#C00425] px-4 py-2 text-sm font-medium text-[#FFFFFF] hover:bg-[#5B0313]"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {/* Statistics Cards — compact 2x2 on phones, 4-col on desktop */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-7 sm:gap-5 lg:grid-cols-4">
                <div className="min-w-0 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] sm:text-xs">
                    Total Emails Analysed
                  </p>
                  <p className="mt-2 font-[Manrope] text-2xl font-bold text-[var(--ink)] sm:mt-3 sm:text-3xl">
                    {stats.total_analyzed}
                  </p>
                </div>

                <div className="min-w-0 rounded-sm border border-[var(--border-strong)] border-t-2 border-t-[var(--danger)] bg-[var(--surface)] p-4 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] sm:text-xs">
                    Phishing Detected
                  </p>
                  <p className="mt-2 font-[Manrope] text-2xl font-bold text-[var(--brand)] sm:mt-3 sm:text-3xl">
                    {stats.phishing_count}
                  </p>
                </div>

                <div className="min-w-0 rounded-sm border border-[var(--border-strong)] border-t-2 border-t-[var(--safe)] bg-[var(--surface)] p-4 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] sm:text-xs">
                    Legitimate Emails
                  </p>
                  <p className="mt-2 font-[Manrope] text-2xl font-bold text-[var(--safe)] sm:mt-3 sm:text-3xl">
                    {stats.legitimate_count}
                  </p>
                </div>

                <div className="min-w-0 rounded-sm border border-[var(--border-strong)] border-t-2 border-t-[var(--warn)] bg-[var(--surface)] p-4 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] sm:text-xs">
                    Suspicious Emails
                  </p>
                  <p className="mt-2 font-[Manrope] text-2xl font-bold text-[var(--warn)] sm:mt-3 sm:text-3xl">
                    {stats.suspicious_count}
                  </p>
                </div>
              </div>

              {/* Clean Empty State only when backend confirms 0 records */}
              {total === 0 ? (
                <div className="mt-8 rounded-sm border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-6 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--bg)] text-[var(--brand)]">
                    <Inbox size={22} strokeWidth={1.7} />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[var(--ink)]">
                    No analysis records yet
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-muted)]">
                    Maya never displays fabricated statistics. Analyse your first email to populate live charts and detection history here.
                  </p>
                  <Link
                    to="/analyze"
                    className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#C00425] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#5B0313]"
                  >
                    Analyse an Email
                    <ArrowRight size={16} />
                  </Link>
                </div>
              ) : (
                <>
                  {/* Charts Row */}
                  <div className="mt-6 grid gap-5 sm:mt-7 sm:gap-6 lg:grid-cols-12">
                    <div className="min-w-0 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-6 lg:col-span-7">
                      <h2 className="text-base font-bold text-[var(--ink)]">Detection Activity</h2>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">Daily email analyses grouped by outcome</p>
                      <div className="mt-4 h-[220px] w-full sm:h-[260px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={stats.activity} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                            <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                            <XAxis
                              dataKey="date"
                              tick={{ fill: chartTick, fontSize: 11 }}
                              axisLine={{ stroke: chartAxis }}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fill: chartTick, fontSize: 11 }}
                              axisLine={{ stroke: chartAxis }}
                            />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: chartBg,
                                borderColor: chartAxis,
                                color: chartInk,
                                borderRadius: '2px',
                                fontSize: '12px',
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', color: chartTick }} />
                            <Line type="monotone" dataKey="total" name="Total" stroke={chartInk} strokeWidth={2} dot={{ r: 3 }} />
                            <Line type="monotone" dataKey="phishing" name="Phishing" stroke={pieColors.Phishing} strokeWidth={2} dot={{ r: 3 }} />
                            <Line type="monotone" dataKey="legitimate" name="Legitimate" stroke={pieColors.Legitimate} strokeWidth={2} dot={{ r: 3 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="min-w-0 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-6 lg:col-span-5">
                      <h2 className="text-base font-bold text-[var(--ink)]">Threat Distribution</h2>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">Breakdown across stored records</p>
                      <div className="mt-4 h-[230px] w-full sm:h-[260px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={80}
                              paddingAngle={2}
                            >
                              {pieData.map((entry) => (
                                <Cell key={entry.name} fill={pieColors[entry.name]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{
                                backgroundColor: chartBg,
                                borderColor: chartAxis,
                                color: chartInk,
                                borderRadius: '2px',
                                fontSize: '12px',
                              }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px', color: chartTick }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Recent Analysis Table */}
                  <div className="mt-7 min-w-0 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)]">
                    <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5 lg:flex-row lg:items-center">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-[var(--ink)]">Recent Analysis</h2>
                        {filtering && <Loader2 size={14} className="animate-spin text-[var(--brand)]" />}
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                        <div className="relative col-span-2">
                          <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--ink-muted)]" />
                          <input
                            type="text"
                            aria-label="Search email subject, sender, or content"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search subject, sender, body..."
                            className="w-full rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] py-2 pr-3 pl-8 text-xs text-[var(--ink)] placeholder-[#5E5E5E] focus:border-[#C00425] focus:outline-none sm:w-56 sm:py-1.5"
                          />
                        </div>

                        <select
                          aria-label="Filter by classification"
                          value={classification}
                          onChange={(e) => setClassification(e.target.value)}
                          className="w-full rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--ink)] focus:border-[#C00425] focus:outline-none sm:w-auto sm:px-3 sm:py-1.5"
                        >
                          <option value="ALL">All Types</option>
                          <option value="PHISHING">Phishing</option>
                          <option value="SUSPICIOUS">Suspicious</option>
                          <option value="LEGITIMATE">Legitimate</option>
                        </select>

                        <select
                          aria-label="Filter by date"
                          value={dateFilter}
                          onChange={(e) => setDateFilter(e.target.value)}
                          className="w-full rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--ink)] focus:border-[#C00425] focus:outline-none sm:w-auto sm:px-3 sm:py-1.5"
                        >
                          <option value="all">All Dates</option>
                          <option value="today">Today</option>
                          <option value="7d">Last 7 Days</option>
                          <option value="30d">Last 30 Days</option>
                        </select>
                      </div>
                    </div>

                    {/* Mobile card list (no awkward horizontal table scrolling on phones) */}
                    <div className="divide-y divide-[var(--border)] md:hidden">
                      {records.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                          No records match the current search or filter.
                        </p>
                      ) : (
                        records.map((row) => (
                          <div key={row.id} className="space-y-3 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold text-[var(--ink)]">
                                  {row.subject}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                                  {row.sender}
                                </p>
                              </div>
                              <VerdictBadge classification={row.classification} compact />
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                              <span>
                                Risk: <strong className="text-[var(--ink)]">{row.risk_score} / 100</strong>
                              </span>
                              <span>{new Date(row.created_at).toLocaleDateString()}</span>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleViewDetails(row.id)}
                                disabled={detailLoadingId === row.id}
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[#C00425] hover:text-[var(--brand)] disabled:opacity-60"
                              >
                                {detailLoadingId === row.id ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <Eye size={13} />
                                )}
                                View Details
                              </button>

                              {confirmDeleteId === row.id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={deletingId === row.id}
                                    onClick={() => handleConfirmDelete(row.id)}
                                    className="rounded-sm bg-[#C00425] px-3 py-2 text-xs font-medium text-[#FFFFFF]"
                                  >
                                    {deletingId === row.id ? '...' : 'Confirm'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-sm border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--ink-soft)]"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(row.id)}
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[var(--border-strong)] text-[var(--ink-muted)] hover:border-[#C00425]/40 hover:text-[var(--brand)]"
                                  aria-label={`Delete record ${row.id}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Desktop & tablet table */}
                    <div className="hidden w-full overflow-x-auto md:block">
                      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            <th className="px-4 py-3">Email Subject</th>
                            <th className="px-4 py-3">Sender</th>
                            <th className="px-4 py-3">Classification</th>
                            <th className="px-4 py-3">Risk Score</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border)]">
                          {records.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                                No records match the current search or filter.
                              </td>
                            </tr>
                          ) : (
                            records.map((row) => (
                              <tr key={row.id} className="transition-colors hover:bg-[var(--bg)]/70">
                                <td className="max-w-[200px] truncate px-4 py-3.5 font-medium text-[var(--ink)]">
                                  {row.subject}
                                </td>
                                <td className="max-w-[160px] truncate px-4 py-3.5 text-xs text-[var(--ink-muted)]">
                                  {row.sender}
                                </td>
                                <td className="px-4 py-3.5">
                                  <VerdictBadge classification={row.classification} compact />
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[var(--ink)]">
                                  {row.risk_score} / 100
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--ink-muted)]">
                                  {new Date(row.created_at).toLocaleDateString()}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleViewDetails(row.id)}
                                      disabled={detailLoadingId === row.id}
                                      className="inline-flex items-center gap-1 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[#C00425] hover:text-[var(--brand)] disabled:opacity-60"
                                    >
                                      {detailLoadingId === row.id ? (
                                        <Loader2 size={13} className="animate-spin" />
                                      ) : (
                                        <Eye size={13} />
                                      )}
                                      View
                                    </button>

                                    {confirmDeleteId === row.id ? (
                                      <>
                                        <button
                                          type="button"
                                          disabled={deletingId === row.id}
                                          onClick={() => handleConfirmDelete(row.id)}
                                          className="rounded-sm bg-[#C00425] px-2 py-1 text-xs font-medium text-[#FFFFFF] hover:bg-[#8F031C] disabled:opacity-60"
                                        >
                                          {deletingId === row.id ? '...' : 'Confirm'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="rounded-sm border border-[var(--border-strong)] px-2 py-1 text-xs text-[var(--ink-soft)] hover:bg-[var(--border)]"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(row.id)}
                                        className="rounded-sm border border-transparent p-1 text-[var(--ink-muted)] transition-colors hover:border-[#C00425]/30 hover:text-[var(--brand)]"
                                        aria-label={`Delete record ${row.id}`}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>

      <AnalysisDetailModal detail={selectedDetail} onClose={() => setSelectedDetail(null)} />
    </div>
  )
}
