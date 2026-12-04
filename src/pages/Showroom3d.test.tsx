import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getA11yViolations } from '../test/axe.ts';
import { loadBike, loadSocks } from '../test/fixtures.ts';
import { ProductPage } from './ProductPage.tsx';

describe('3D showroom page additions', () => {
  it('plots official stack/reach values and syncs the chosen size with the buy box', () => {
    render(<ProductPage product={loadBike()} />);
    const map = screen.getByRole('group', { name: 'Choisir une taille sur la carte' });
    const m = within(map).getByRole('button', { name: /^M/ });
    expect(m).toHaveTextContent('572 / 391 mm');
    fireEvent.click(m);
    expect(m).toHaveAttribute('aria-pressed', 'true');
    const sizeGroup = screen.getByRole('group', { name: /^Taille/ });
    const checked = within(sizeGroup)
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).checked);
    expect(checked?.closest('label')?.textContent).toBe('M');
  });

  it('labels the AI guide honestly and states that packs have no volume discount', () => {
    render(<ProductPage product={loadSocks()} />);
    expect(screen.getByText(/^Guide (IA|·)/)).toBeInTheDocument();
    expect(screen.getByText(/Aucune remise sur quantité/)).toBeInTheDocument();
  });

  it('has no axe violations with the showroom', async () => {
    const { container } = render(<ProductPage product={loadBike()} />);
    expect(await getA11yViolations(container)).toEqual([]);
  });
});
