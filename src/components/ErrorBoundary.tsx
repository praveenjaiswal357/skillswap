import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SkillSwap render error:', error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="content coming-soon" role="alert">
          <p className="eyebrow">SOMETHING WENT WRONG</p>
          <h1>Unable to display SkillSwap</h1>
          <p>An unexpected error occurred in this view. Reload the page to continue.</p>
          <button className="profile-done" style={{ maxWidth: 200, margin: '16px auto 0' }} onClick={() => window.location.reload()}>
            Reload page
          </button>
        </main>
      )
    }

    return this.props.children
  }
}
