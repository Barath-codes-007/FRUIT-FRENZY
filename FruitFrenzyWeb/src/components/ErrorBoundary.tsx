import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('[FruitFrenzy] UI error caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ff-loading" role="alert">
          <AlertTriangle size={48} color="#E11D48" />
          <h1 className="ff-h2">Oops — Fruit Basket Spilled</h1>
          <p className="ff-subtitle">{this.state.message}</p>
          <button
            type="button"
            className="ff-btn ff-btn-primary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={18} /> Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
