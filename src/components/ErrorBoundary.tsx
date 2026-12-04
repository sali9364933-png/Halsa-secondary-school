import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FBFF] text-[#0F294D] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DBEAFE] rounded-2xl p-8 space-y-4 shadow-sm">
            <p className="text-xs font-mono uppercase tracking-widest text-[#1D4ED8]">
              Halsa Secondary School
            </p>
            <h1 className="text-2xl font-bold font-editorial text-[#0F294D]">
              Unable to load this section
            </h1>
            <p className="text-sm text-slate-600 break-words leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1D4ED8] text-white text-sm font-medium rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
