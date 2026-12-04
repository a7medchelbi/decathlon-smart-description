import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StatusView } from './StatusView.tsx';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Catches rendering errors so one broken section never blanks the whole page. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erreur d’affichage du produit', error, info.componentStack);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <StatusView tone="error" title="Un problème d’affichage est survenu">
        <p>Cette fiche n’a pas pu s’afficher correctement.</p>
        <p>
          <a href={window.location.href}>Recharger la page</a>
        </p>
      </StatusView>
    );
  }
}
