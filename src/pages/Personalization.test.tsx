import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App.tsx';
import { parsePreferences } from '../hooks/usePreferences.ts';
import { getA11yViolations } from '../test/axe.ts';
import { loadBike } from '../test/fixtures.ts';

const bikeName = loadBike().name.value;

async function openBike() {
  window.history.replaceState(null, '', '/?produit=velo');
  const view = render(<App />);
  await screen.findByRole('heading', { level: 1, name: bikeName });
  return view;
}

const levelGroup = () => screen.getByRole('group', { name: 'Votre niveau' });

describe('level-adapted description', () => {
  it('starts at the level suggested by the dataset and adapts the text', async () => {
    await openBike();
    // The dataset says "confirmé" for the bike → intermediate suggestion.
    expect(within(levelGroup()).getByRole('radio', { name: /Intermédiaire/ })).toBeChecked();
    expect(screen.getByText(/Transmission SRAM Apex 12 vitesses en mono plateau/)).toBeVisible();

    fireEvent.click(within(levelGroup()).getByRole('radio', { name: /Débutant/ }));
    expect(screen.getByText('Il a 12 vitesses avec un seul plateau à l’avant.')).toBeVisible();
    expect(parsePreferences(window.localStorage.getItem('fiche-cameleon:preferences')).level).toBe(
      'debutant',
    );
    expect(screen.getByText(/rédigé par une IA \(Claude\)/)).toBeInTheDocument();
  });

  it('every sentence exposes its cited facts', async () => {
    await openBike();
    const button = screen.getByRole('button', { name: /Sources de la phrase 1/ });
    fireEvent.click(button);
    expect(screen.getByText(/Poids environ en taille M \(kg\) : 10,88/)).toBeVisible();
  });

  it('keeps the verified text when live AI is unavailable', async () => {
    await openBike();
    const original = window.fetch;
    window.fetch = () => Promise.resolve(new Response('{}', { status: 503 }));
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Reformuler en direct (IA)' }));
      expect(await screen.findByRole('status')).toHaveTextContent(/pas configurée/);
      expect(screen.getByText(/Transmission SRAM Apex 12 vitesses/)).toBeVisible();
    } finally {
      window.fetch = original;
    }
  });
});

describe('display preferences', () => {
  it('scales text, reinforces contrast and remembers it', async () => {
    await openBike();
    fireEvent.click(screen.getByRole('radio', { name: 'Texte très grand' }));
    expect(document.documentElement.dataset.fontScale).toBe('tres-grand');
    const contrast = screen.getByRole('button', { name: 'Contraste renforcé' });
    fireEvent.click(contrast);
    expect(contrast).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.contrast).toBe('high');
  });

  it('switches to simplified reading and back', async () => {
    await openBike();
    fireEvent.click(screen.getByRole('button', { name: 'Lecture simplifiée' }));
    expect(screen.getByText('Tailles disponibles en ligne')).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByText('Il a 12 vitesses avec un seul plateau à l’avant.')).toBeVisible();
    expect(await getA11yViolations(document.body)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à la fiche complète' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('is honest about missing review texts', async () => {
    await openBike();
    expect(screen.getByText(/Le texte des avis ne fait pas partie des données officielles/)).toBe(
      screen.getByText(/nous n’affichons ni avis inventés/),
    );
  });
});

describe('preferences parsing', () => {
  it('ignores malformed storage', () => {
    expect(parsePreferences('{oops').level).toBeNull();
    expect(parsePreferences('{"level":"guru","fontScale":"x"}')).toEqual({
      level: null,
      fontScale: 'normal',
      highContrast: false,
      simpleReading: false,
      effects: true,
    });
  });
});
