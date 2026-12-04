import axe from 'axe-core';

/**
 * Runs axe-core on a rendered container and returns a readable list of
 * violations (empty array = no detectable accessibility violation).
 * `color-contrast` is disabled because jsdom does not compute styles;
 * contrast is verified on the design tokens instead.
 */
export async function getA11yViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.map(
    (violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} élément(s))`,
  );
}
