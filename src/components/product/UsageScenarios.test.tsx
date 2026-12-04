import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { loadBike, loadSocks } from '../../test/fixtures.ts';
import { UsageScenarios } from './UsageScenarios.tsx';

describe('UsageScenarios', () => {
  it('quotes the official "designed for" text and the referenced sports for socks', () => {
    const socks = loadSocks();
    render(<UsageScenarios product={socks} />);
    expect(screen.getByText(/joueur de tennis/i)).toBeInTheDocument();
    expect(
      screen.getByText(`${socks.sports.length} pratiques listées dans la fiche`),
    ).toBeInTheDocument();
    expect(screen.queryByText('Limites d’utilisation')).toBeNull();
  });

  it('adds the published limits and storage advice for the bike', () => {
    render(<UsageScenarios product={loadBike()} />);
    expect(screen.getByText('110 kg')).toBeInTheDocument();
    expect(screen.getByText('Largeur de pneus')).toBeInTheDocument();
    expect(screen.getByText(/Stocker le vélo dans un endroit sec/)).toBeInTheDocument();
  });
});
