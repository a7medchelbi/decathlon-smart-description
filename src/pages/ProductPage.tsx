import { useEffect, useState } from 'react';
import { AccessoryAdvisor } from '../components/bike/AccessoryAdvisor.tsx';
import { BikeSizeAdvisor } from '../components/bike/BikeSizeAdvisor.tsx';
import { FitGeometryTable } from '../components/bike/FitGeometryTable.tsx';
import { RepairPassport } from '../components/bike/RepairPassport.tsx';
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
import {
  DurabilityPanel,
  PackCalculator,
  SockSizeAdvisor,
} from '../components/textile/SockTools.tsx';
import type { Product } from '../types/product.ts';
import { EXPERIENCES, type SectionId } from './experiences.ts';

interface SectionContext {
  product: Product;
  selectedSize: string | null;
  selectSize: (size: string) => void;
}

/** Returns the section content, or null when the product has nothing for it. */
function renderSection(id: SectionId, { product, selectedSize, selectSize }: SectionContext) {
  const sizeProps = { selectedSize, onSelectSize: selectSize };
  switch (id) {
    case 'highlights':
      return product.benefits.length > 0 ? <Highlights product={product} /> : null;
    case 'sports':
      return product.sports.length > 0 ? <SportsList product={product} /> : null;
    case 'specs':
      return product.attributes.length > 0 ? <SpecList product={product} /> : null;
    case 'details':
      return product.sections.length > 0 ? <DetailSections product={product} /> : null;
    case 'care':
      return <CareSection product={product} />;
    case 'sizeGuide':
      return product.kind === 'bike' ? (
        <BikeSizeAdvisor product={product} {...sizeProps} />
      ) : (
        <SockSizeAdvisor product={product} {...sizeProps} />
      );
    case 'pack':
      return product.kind === 'textile' ? (
        <PackCalculator product={product} selectedSize={selectedSize} />
      ) : null;
    case 'durability':
      return product.kind === 'textile' ? <DurabilityPanel product={product} /> : null;
    case 'geometry':
      return product.kind === 'bike' ? (
        <FitGeometryTable product={product} selectedSize={selectedSize} />
      ) : null;
    case 'accessories':
      return product.kind === 'bike' ? <AccessoryAdvisor product={product} /> : null;
    case 'repair':
      return product.kind === 'bike' ? <RepairPassport product={product} /> : null;
  }
}

/** Product page: layout, theme, tools and section order follow the product kind. */
export function ProductPage({ product }: { product: Product }) {
  const experience = EXPERIENCES[product.kind];
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const context: SectionContext = { product, selectedSize, selectSize: setSelectedSize };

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
      <ProductHero
        product={product}
        eyebrow={experience.eyebrow}
        selectedSize={selectedSize}
        onSizeChange={setSelectedSize}
      />
      {experience.sections.map((section) => {
        const content = renderSection(section.id, context);
        return content === null ? null : (
          <Section
            key={section.id}
            title={section.title}
            {...(section.intro ? { intro: section.intro } : {})}
          >
            {content}
          </Section>
        );
      })}
      <div className="container" style={{ paddingBottom: 'var(--space-12)' }}>
        <DataTransparency product={product} />
      </div>
    </article>
  );
}
