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
        <div className="min-h-screen bg-[#FAF8F7] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5DCDC] p-8 space-y-4">
            <p className="text-xs font-mono uppercase tracking-widest text-[#6B0F1A]">
              Halsa Secondary School
            </p>
            <h1 className="text-2xl font-bold font-editorial text-[#111111]">
              Unable to load this section
            </h1>
            <p className="text-sm text-neutral-600 break-words leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#6B0F1A] text-white text-sm font-medium hover:bg-[#4A0404] transition-colors cursor-pointer"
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
