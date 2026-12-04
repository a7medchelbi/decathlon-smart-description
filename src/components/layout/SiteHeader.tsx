import type { MouseEvent } from 'react';
import { productHref } from '../../hooks/useProductParam.ts';
import { CATALOG, PRODUCT_IDS } from '../../services/catalog.ts';
import type { ProductId } from '../../types/product.ts';
import styles from './SiteHeader.module.css';

interface SiteHeaderProps {
  current: ProductId | null;
  onNavigate: (id: ProductId) => void;
}

export function SiteHeader({ current, onNavigate }: SiteHeaderProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: ProductId) => {
    // Let modified clicks (new tab, etc.) behave like normal links.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onNavigate(id);
  };

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <p className={styles.brand}>
          <span className={styles.mark} aria-hidden="true" />
          Fiche caméléon
          <span className={styles.tag} aria-hidden="true">
            LAB 2026
          </span>
        </p>
        <nav aria-label="Choisir un produit">
          <ul className={styles.switcher}>
            {PRODUCT_IDS.map((id) => (
              <li key={id}>
                <a
                  className={styles.link}
                  href={productHref(id)}
                  aria-current={id === current ? 'page' : undefined}
                  onClick={(event) => handleClick(event, id)}
                >
                  {CATALOG[id].navLabel}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
