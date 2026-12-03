import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0D] text-[#F5F3EE] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-white/10 bg-[#141519] p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-3">
              C&amp;C Transportation
            </p>
            <h1 className="font-display text-3xl text-white mb-3">
              We encountered a temporary issue
            </h1>
            <p className="text-sm text-neutral-300 leading-relaxed mb-6">
              Please refresh the page or return to the homepage. If you need immediate dispatch
              assistance in Los Angeles, call our 24/7 dispatch line directly.
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-5 py-2.5 bg-[#C5A059] text-[#0B0B0D] text-sm font-medium hover:bg-[#D6B676] transition-colors whitespace-nowrap"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-5 py-2.5 border border-white/20 text-sm text-white hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
