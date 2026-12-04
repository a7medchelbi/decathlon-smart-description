import { DisplayToolbar } from './components/layout/DisplayToolbar.tsx';
import { SiteHeader } from './components/layout/SiteHeader.tsx';
import { WarpTransition } from './components/scene/WarpTransition.tsx';
import { usePreferences } from './hooks/usePreferences.ts';
import { useEffectsEnabled, useSceneMotion } from './hooks/useSceneMotion.ts';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { useProductParam } from './hooks/useProductParam.ts';
import { InvalidProduct, ProductView } from './pages/ProductView.tsx';

function App() {
  const { param, navigate } = useProductParam();
  const preferences = usePreferences();
  const effects = useEffectsEnabled(preferences.effects && !preferences.simpleReading);
  useSceneMotion(effects);

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <SiteHeader current={param.status === 'valid' ? param.id : null} onNavigate={navigate} />
      <DisplayToolbar />
      <WarpTransition productId={param.status === 'valid' ? param.id : null} enabled={effects} />
      <main id="contenu" tabIndex={-1}>
        {param.status === 'valid' ? (
          <ErrorBoundary key={param.id}>
            <ProductView id={param.id} />
          </ErrorBoundary>
        ) : (
          <InvalidProduct value={param.value} />
        )}
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>
            Prototype réalisé pour le défi Decathlon Digital de la Nuit de l’Info 2026, à partir du
            jeu de données officiel du défi.
          </p>
        </div>
      </footer>
    </>
  );
}

export default App;
