import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type * as Catalog from '../services/catalog.ts';
import type { LoadResult } from '../services/catalog.ts';
import { ProductView } from './ProductView.tsx';

const failure: LoadResult = {
  ok: false,
  error: {
    kind: 'load-failed',
    message: 'Impossible de charger les données du produit (velo.json).',
  },
};

const loadProduct = vi.fn<() => Promise<LoadResult>>();

vi.mock('../services/catalog.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof Catalog>()),
  loadProduct: () => loadProduct(),
}));

describe('ProductView states', () => {
  it('shows a loading state, then a French error with a working retry', async () => {
    let resolve: (result: LoadResult) => void = () => undefined;
    loadProduct.mockImplementationOnce(() => new Promise((r) => (resolve = r)));
    render(<ProductView id="velo" />);

    expect(screen.getByRole('status')).toHaveTextContent('Chargement du produit…');
    await act(async () => resolve(failure));

    expect(screen.getByRole('alert')).toHaveTextContent('Impossible d’afficher ce produit');
    expect(screen.getByText(failure.ok ? '' : failure.error.message)).toBeInTheDocument();

    loadProduct.mockResolvedValueOnce(failure);
    await act(async () => screen.getByRole('button', { name: 'Réessayer' }).click());
    expect(loadProduct).toHaveBeenCalledTimes(2);
  });
});
