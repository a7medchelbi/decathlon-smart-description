import { useEffect } from 'react';
import { ProductHero } from '../components/product/ProductHero.tsx';
import {
  CareSection,
  DataTransparency,
  DetailSections,
  Highlights,
  SpecList,
  SportsList,
} from '../components/product/ProductSections.tsx';
import { Section } from '../components/product/Section.tsx';
import type { Product } from '../types/product.ts';
import { EXPERIENCES, type SectionId } from './experiences.ts';

const SECTION_CONTENT: Record<SectionId, (product: Product) => boolean> = {
  highlights: (p) => p.benefits.length > 0,
  sports: (p) => p.sports.length > 0,
  specs: (p) => p.attributes.length > 0,
  details: (p) => p.sections.length > 0,
  care: () => true,
};

function renderSection(id: SectionId, product: Product) {
  switch (id) {
    case 'highlights':
      return <Highlights product={product} />;
    case 'sports':
      return <SportsList product={product} />;
    case 'specs':
      return <SpecList product={product} />;
    case 'details':
      return <DetailSections product={product} />;
    case 'care':
      return <CareSection product={product} />;
  }
}

/** Product page: layout, theme and section order follow the product kind. */
export function ProductPage({ product }: { product: Product }) {
  const experience = EXPERIENCES[product.kind];

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.experience = product.kind;
    document.title = `${product.name.value} · Fiche caméléon`;
    return () => {
      delete root.dataset.experience;
    };
  }, [product]);

  return (
    <article className="product-page" data-kind={product.kind}>
      <ProductHero product={product} eyebrow={experience.eyebrow} />
      {experience.sections
        .filter((section) => SECTION_CONTENT[section.id](product))
        .map((section) => (
          <Section
            key={section.id}
            title={section.title}
            {...(section.intro ? { intro: section.intro } : {})}
          >
            {renderSection(section.id, product)}
          </Section>
        ))}
      <div className="container" style={{ paddingBottom: 'var(--space-12)' }}>
        <DataTransparency product={product} />
      </div>
    </article>
  );
}
