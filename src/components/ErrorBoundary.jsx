import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-dvh flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--text-primary)]">
          <div className="surface-card rounded-[20px] max-w-md w-full p-6 text-center space-y-3">
            <h1 className="font-display font-bold text-lg text-primary">
              Something went wrong
            </h1>
            <p className="text-xs text-secondary leading-relaxed">
              An unexpected view error occurred. Reload the page to return to OpsKitAI.
            </p>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '/';
                window.location.reload();
              }}
              className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
            >
              Reload OpsKitAI
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
