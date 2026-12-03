import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App.tsx';
import { getA11yViolations } from './test/axe.ts';

describe('App shell', () => {
  it('renders the page landmarks and a single level-1 heading', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('provides a skip link that targets the main content', () => {
    render(<App />);

    const skipLink = screen.getByRole('link', { name: 'Aller au contenu' });
    expect(skipLink).toHaveAttribute('href', '#contenu');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenu');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<App />);

    expect(await getA11yViolations(container)).toEqual([]);
  });
});
