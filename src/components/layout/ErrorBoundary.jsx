import { Component } from 'react'
import { AlertTriangle, Home, RotateCw } from 'lucide-react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch() {
    // Error details are intentionally hidden from end users
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    this.setState({ hasError: false })
    this.props.onGoHome?.()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="px-4 py-10 text-text">
          <div
            role="alert"
            className="mx-auto max-w-md rounded-md border border-danger/40 bg-surface p-6 text-center"
          >
            <AlertTriangle
              size={32}
              className="mx-auto mb-3 text-danger"
              aria-hidden="true"
            />
            <h1 className="text-base font-bold text-text">
              Terjadi kesalahan pada halaman ini
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Tampilan mengalami gangguan sementara. Silakan muat ulang halaman
              atau kembali ke Beranda.
            </p>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-sm bg-accent text-sm font-semibold text-on-accent transition active:scale-[0.98]"
              >
                <RotateCw size={16} aria-hidden="true" />
                <span>Muat ulang</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface-2 text-xs font-semibold text-text transition hover:border-accent active:scale-[0.98]"
              >
                <Home size={15} aria-hidden="true" />
                <span>Ke Beranda</span>
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
