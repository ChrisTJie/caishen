import { Component, type ReactNode } from 'react';

interface ChunkBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ChunkBoundaryState {
  failed: boolean;
}

export class ChunkBoundary extends Component<ChunkBoundaryProps, ChunkBoundaryState> {
  state: ChunkBoundaryState = { failed: false };

  static getDerivedStateFromError(): ChunkBoundaryState {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback) return this.props.fallback;
    return (
      <div className="py-24 text-center" role="alert">
        <p className="mb-4 text-sm text-yellow-100">時辰表載入失敗</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-11 rounded-full border border-yellow-500/50 bg-red-950/90 px-4 py-2 text-sm font-bold text-yellow-50"
        >
          重新整理
        </button>
      </div>
    );
  }
}
