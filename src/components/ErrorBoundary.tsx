import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Stickman Battle runtime error:', error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <main
        role="alert"
        style={{
          position: 'fixed',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#070812',
          color: '#f8fafc',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}
      >
        <section
          style={{
            width: 'min(100%, 480px)',
            padding: 28,
            borderRadius: 16,
            border: '1px solid #41516c',
            background: '#0f172a',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.55)',
          }}
        >
          <h1 style={{ fontSize: 22, marginBottom: 10, color: '#fde68a' }}>
            Không thể hiển thị trò chơi
          </h1>
          <p style={{ fontSize: 14, lineHeight: 1.5, color: '#cbd5e1', marginBottom: 14 }}>
            Đã xảy ra lỗi khi khởi chạy giao diện. Hãy tải lại trang để thử lại.
          </p>
          <p
            style={{
              fontSize: 12,
              lineHeight: 1.4,
              color: '#94a3b8',
              background: '#070b14',
              padding: '10px 12px',
              borderRadius: 8,
              marginBottom: 18,
              wordBreak: 'break-word',
            }}
          >
            {error.message || 'Unknown error'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(110deg, #ffdf94, #ffb54a 65%, #ff8336)',
              color: '#090c15',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Tải lại trang
          </button>
        </section>
      </main>
    );
  }
}
