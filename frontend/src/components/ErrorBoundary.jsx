import { Component } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'An unexpected rendering error occurred.' }
  }

  componentDidCatch(error) {
    // Keep console visibility for debugging without crashing silently
    console.error('Maya UI error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[var(--ink)]">
          <div className="w-full max-w-md rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-sm border border-[#C00425]/35 bg-[#C00425]/10 text-[var(--brand)]">
              <AlertTriangle size={20} strokeWidth={1.8} />
            </div>
            <h1 className="mt-4 font-[Manrope] text-xl font-bold text-[var(--ink)]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">{this.state.message}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#C00425] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#5B0313]"
              >
                <RotateCcw size={14} />
                Reload Page
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--border)]"
              >
                Go Home
              </Link>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
