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
    console.error('PhishGuard UI error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] px-6 text-[#202820]">
          <div className="w-full max-w-md rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-sm border border-[#B85D50]/35 bg-[#B85D50]/10 text-[#B85D50]">
              <AlertTriangle size={20} strokeWidth={1.8} />
            </div>
            <h1 className="mt-4 font-[Manrope] text-xl font-bold text-[#202820]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#434D44]">{this.state.message}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#54745A] px-4 py-2 text-sm font-medium text-[#F6F5F0] transition-colors hover:bg-[#3F5944]"
              >
                <RotateCcw size={14} />
                Reload Page
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="inline-flex items-center rounded-md border border-[#D5D3C8] bg-[#FCFBF8] px-4 py-2 text-sm font-medium text-[#202820] hover:bg-[#E8E7DF]"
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
