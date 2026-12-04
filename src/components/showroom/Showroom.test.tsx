import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { loadBike, loadSocks } from '../../test/fixtures.ts';
import { Showroom } from './Showroom.tsx';

describe('Showroom', () => {
  it('shows a marker only for benefits that exist in the dataset', () => {
    const bike = loadBike();
    const variant = bike.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={bike} variant={variant} />);
    const markers = screen.getAllByRole('button', { name: /^Point \d/ });
    expect(markers).toHaveLength(4);
    for (const marker of markers) {
      const label = marker.getAttribute('aria-label')?.replace(/^Point \d : /, '');
      expect(bike.benefits.map((b) => b.label.value)).toContain(label);
    }
  });

  it('opens a marker with its official benefit text and closes with Escape', () => {
    const socks = loadSocks();
    const variant = socks.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={socks} variant={variant} />);
    const marker = screen.getAllByRole('button', { name: /^Point 1/ })[0];
    if (!marker) throw new Error('no marker');
    fireEvent.click(marker);
    expect(marker).toHaveAttribute('aria-expanded', 'true');
    const benefit = socks.benefits.find((b) =>
      marker.getAttribute('aria-label')?.endsWith(b.label.value),
    );
    expect(screen.getByText(benefit?.text.value ?? 'missing')).toBeVisible();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(marker).toHaveAttribute('aria-expanded', 'false');
  });

  it('hides markers in studio mode and on other photos, and says it is not a 3D model', () => {
    const socks = loadSocks();
    const variant = socks.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={socks} variant={variant} />);
    expect(screen.getByText(/ce n’est pas un modèle 3D/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Studio' }));
    expect(screen.queryByRole('button', { name: /^Point \d/ })).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Analyse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la photo 2' }));
    expect(screen.queryByRole('button', { name: /^Point \d/ })).toBeNull();
  });

  it('shows the official composition as read-out', () => {
    const socks = loadSocks();
    const variant = socks.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={socks} variant={variant} />);
    expect(screen.getByText('79 % coton')).toBeInTheDocument();
  });
});

describe('Showroom close-up and 3D modes', () => {
  it('offers a loupe on the full-resolution official photo, movable with buttons', () => {
    const socks = loadSocks();
    const variant = socks.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={socks} variant={variant} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Loupe' }));
    const image = screen.getByAltText(/agrandie$/);
    expect(image.getAttribute('src')).toContain('2000x2000');
    const frame = image.parentElement;
    expect(frame?.style.getPropertyValue('--ox')).toBe('50%');
    fireEvent.click(screen.getByRole('button', { name: 'Déplacer la loupe vers la droite' }));
    expect(frame?.style.getPropertyValue('--ox')).toBe('60%');
    fireEvent.click(screen.getByRole('button', { name: '×4' }));
    expect(frame?.style.getPropertyValue('--z')).toBe('4');
    expect(screen.queryByRole('button', { name: /^Point \d/ })).toBeNull();
  });

  it('shows no 3D mode while no generated model is registered', () => {
    const bike = loadBike();
    const variant = bike.variants[0];
    if (!variant) throw new Error('fixture without variant');
    render(<Showroom product={bike} variant={variant} />);
    expect(screen.queryByRole('radio', { name: /3D/ })).toBeNull();
  });
});
