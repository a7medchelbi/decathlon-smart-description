/**
 * Phase 0 shell. Product data and experiences arrive in later phases:
 * this component must never contain hardcoded product information.
 */
function App() {
  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="site-header">
        <p className="site-header__brand">Description produit caméléon</p>
      </header>
      <main id="contenu" tabIndex={-1}>
        <h1>Une fiche produit qui s'adapte</h1>
        <p>
          Chaque produit mérite sa propre expérience : la mise en page, le contenu et les
          fonctionnalités s'adaptent au produit, à votre niveau et à vos besoins d'accessibilité.
        </p>
      </main>
    </>
  );
}

export default App;
