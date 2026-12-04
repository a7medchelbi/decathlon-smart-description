import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getA11yViolations } from '../test/axe.ts';
import { loadBike, loadSocks } from '../test/fixtures.ts';
import { ProductPage } from './ProductPage.tsx';

const sectionHeadings = () =>
  screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('ProductPage per experience', () => {
  it('gives socks and bike genuinely different structures', () => {
    const { unmount } = render(<ProductPage product={loadSocks()} />);
    const socks = sectionHeadings();
    unmount();
    render(<ProductPage product={loadBike()} />);
    const bike = sectionHeadings();
    expect(socks).toContain('Combien de paires ?');
    expect(socks).not.toContain('Géométrie et ajustement');
    expect(bike).toContain('Géométrie et ajustement');
    expect(bike).toContain('Équiper mon vélo');
    expect(bike).not.toContain('Combien de paires ?');
  });

  it('bike size advisor recommends from official ranges and syncs the selection', () => {
    render(<ProductPage product={loadBike()} />);
    fireEvent.change(screen.getByLabelText('Votre taille'), { target: { value: '176' } });
    const choose = screen.getByRole('button', { name: 'Choisir la taille M' });
    fireEvent.click(choose);
    const table = screen.getByRole('table');
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((h) => h.textContent);
    expect(headers).toContain('M (sélectionnée)');
    const sizeGroup = screen.getByRole('group', { name: /^Taille/ });
    const checked = within(sizeGroup)
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).checked);
    expect(checked?.closest('label')?.textContent).toBe('M');
  });

  it('refuses to extrapolate outside published ranges', () => {
    render(<ProductPage product={loadBike()} />);
    fireEvent.change(screen.getByLabelText('Votre taille'), { target: { value: '210' } });
    expect(screen.getByText(/en dehors des guides publiés/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Choisir la taille/ })).toBeNull();
  });

  it('sock advisor maps a shoe size and the pack calculator computes totals', () => {
    render(<ProductPage product={loadSocks()} />);
    fireEvent.change(screen.getByLabelText('Votre pointure'), { target: { value: '42' } });
    const advisor = screen.getByLabelText('Votre pointure').closest('div[class*="panel"]');
    if (!(advisor instanceof HTMLElement)) throw new Error('advisor panel not found');
    expect(within(advisor).getByText('39/42', { selector: 'strong' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Un lot de plus' }));
    expect(screen.getByText('6 paires')).toBeInTheDocument();
  });

  it('has no axe violations with the tools rendered', async () => {
    for (const product of [loadSocks(), loadBike()]) {
      const { container, unmount } = render(<ProductPage product={product} />);
      expect(await getA11yViolations(container)).toEqual([]);
      unmount();
    }
  });
});
