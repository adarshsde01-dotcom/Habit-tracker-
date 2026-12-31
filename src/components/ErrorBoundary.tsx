import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Sync issue (${parsed.operationType || 'database'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#100C0A] text-[#F5EDE5] flex items-center justify-center p-6">
          <div className="bento-panel max-w-md w-full p-8 text-center">
            <h1 className="font-display text-3xl tracking-wide mb-3">Something went wrong</h1>
            <p className="text-sm text-[#A99A8D] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-bronze inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
              Reload dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
