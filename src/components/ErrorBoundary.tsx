import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen limitless-canvas flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0B1328] border border-sky-400/25 p-8 glow-frame text-center">
            <h1 className="text-2xl font-semibold text-white mb-3">Something went wrong</h1>
            <p className="text-sm text-slate-300 mb-6 break-words">
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-sky-400 text-[#03060E] text-sm font-semibold hover:bg-sky-300 transition-colors glow-btn"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
