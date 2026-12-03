import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App.tsx';
import { getA11yViolations } from './test/axe.ts';
import { loadBike, loadSocks } from './test/fixtures.ts';

const socksName = loadSocks().name.value;
const bikeName = loadBike().name.value;

function openAt(search: string) {
  window.history.replaceState(null, '', `/${search}`);
  return render(<App />);
}

const productTitle = (name: string) => screen.findByRole('heading', { level: 1, name });

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App shell', () => {
  it('renders landmarks and a skip link targeting the main content', async () => {
    openAt('');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenu');
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute(
      'href',
      '#contenu',
    );
    await productTitle(socksName);
  });

  it('shows the socks by default with the textile experience', async () => {
    openAt('');
    await productTitle(socksName);
    expect(document.documentElement.dataset.experience).toBe('textile');
    expect(document.title).toContain(socksName);
  });

  it('opens the bike from ?produit=velo with the bike experience', async () => {
    openAt('?produit=velo');
    await productTitle(bikeName);
    expect(document.documentElement.dataset.experience).toBe('bike');
    expect(screen.getByRole('heading', { level: 2, name: 'Fiche technique' })).toBeInTheDocument();
  });

  it('switches product from the switcher and updates the URL', async () => {
    openAt('?produit=chaussettes');
    await productTitle(socksName);
    const nav = screen.getByRole('navigation', { name: 'Choisir un produit' });
    expect(within(nav).getByRole('link', { name: 'Chaussettes' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    act(() => {
      within(nav).getByRole('link', { name: 'Vélo gravel' }).click();
    });
    await productTitle(bikeName);
    expect(window.location.search).toBe('?produit=velo');
    expect(within(nav).getByRole('link', { name: 'Vélo gravel' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('reacts to the browser back button', async () => {
    openAt('?produit=chaussettes');
    await productTitle(socksName);
    act(() => {
      window.history.pushState(null, '', '/?produit=velo');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await productTitle(bikeName);
  });

  it('shows a French message for an unknown product', () => {
    openAt('?produit=raquette');
    expect(screen.getByRole('heading', { level: 1, name: 'Produit introuvable' })).toBeVisible();
    expect(screen.getByText(/« raquette » n’existe pas/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Vélo gravel' }),
    ).toHaveAttribute('href', '?produit=velo');
  });

  it('hides legacy sock colours and disables nothing that is purchasable', async () => {
    openAt('?produit=chaussettes');
    await productTitle(socksName);
    const colours = screen.getAllByRole('radio', { name: /blanc|noir/ });
    expect(colours.map((radio) => radio.parentElement?.textContent)).toEqual([
      'blanc ultra',
      'noir fumé',
    ]);
    const sizes = screen.getAllByRole('radio', { name: /\d\d\/\d\d/ });
    expect(sizes.every((radio) => !(radio as HTMLInputElement).disabled)).toBe(true);
  });

  it.each([
    ['chaussettes', socksName],
    ['velo', bikeName],
  ])('has no detectable accessibility violations on %s', async (id, name) => {
    const { container } = openAt(`?produit=${id}`);
    await productTitle(name);
    expect(await getA11yViolations(container)).toEqual([]);
  });
});
