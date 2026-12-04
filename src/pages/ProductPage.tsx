import { useEffect, useState } from 'react';
import { AccessoryAdvisor } from '../components/bike/AccessoryAdvisor.tsx';
import { BikeSizeAdvisor } from '../components/bike/BikeSizeAdvisor.tsx';
import { FitGeometryTable } from '../components/bike/FitGeometryTable.tsx';
import { RepairPassport } from '../components/bike/RepairPassport.tsx';
import { StackReachPlot } from '../components/bike/StackReachPlot.tsx';
import { LevelDescription } from '../components/personal/LevelDescription.tsx';
import { suggestedLevel } from '../components/personal/levels.ts';
import { ProductHero } from '../components/product/ProductHero.tsx';
import {
  CareSection,
  DataTransparency,
  DetailSections,
  Highlights,
  SpecList,
} from '../components/product/ProductSections.tsx';
import { Reviews } from '../components/product/Reviews.tsx';
import { Section } from '../components/product/Section.tsx';
import { UsageScenarios } from '../components/product/UsageScenarios.tsx';
import {
  DurabilityPanel,
  PackCalculator,
  SockSizeAdvisor,
} from '../components/textile/SockTools.tsx';
import { Environment } from '../components/scene/Environment.tsx';
import { setPreferences, usePreferences } from '../hooks/usePreferences.ts';
import { useEffectsEnabled } from '../hooks/useSceneMotion.ts';
import type { Level } from '../services/ai/validate.ts';
import type { Product } from '../types/product.ts';
import { EXPERIENCES, type SectionId } from './experiences.ts';
import { SimpleReading } from './SimpleReading.tsx';

interface SectionContext {
  product: Product;
  selectedSize: string | null;
  selectSize: (size: string) => void;
  level: Level;
  suggested: Level;
}

/** Returns the section content, or null when the product has nothing for it. */
function renderSection(id: SectionId, context: SectionContext) {
  const { product, selectedSize, selectSize } = context;
  const sizeProps = { selectedSize, onSelectSize: selectSize };
  switch (id) {
    case 'personalized':
      return (
        <LevelDescription
          product={product}
          level={context.level}
          suggested={context.suggested}
          onLevelChange={(level) => setPreferences({ level })}
        />
      );
    case 'reviews':
      return <Reviews product={product} />;
    case 'highlights':
      return product.benefits.length > 0 ? <Highlights product={product} /> : null;
    case 'sports':
      return <UsageScenarios product={product} />;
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
        <>
          <StackReachPlot
            product={product}
            selectedSize={selectedSize}
            onSelectSize={sizeProps.onSelectSize}
          />
          <FitGeometryTable product={product} selectedSize={selectedSize} />
        </>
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
  const preferences = usePreferences();
  const suggested = suggestedLevel(product);
  const effects = useEffectsEnabled(preferences.effects);
  const context: SectionContext = {
    product,
    selectedSize,
    selectSize: setSelectedSize,
    level: preferences.level ?? suggested,
    suggested,
  };

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.experience = product.kind;
    document.title = `${product.name.value} · Fiche caméléon`;
    return () => {
      delete root.dataset.experience;
    };
  }, [product]);

  if (preferences.simpleReading) return <SimpleReading product={product} />;

  return (
    <article className="product-page" data-kind={product.kind}>
      <Environment key={product.kind} kind={product.kind} effects={effects} />
      <ProductHero
        product={product}
        eyebrow={experience.eyebrow}
        selectedSize={selectedSize}
        onSizeChange={setSelectedSize}
      />
      {experience.sections
        .map((section) => ({ section, content: renderSection(section.id, context) }))
        .filter(({ content }) => content !== null)
        .map(({ section, content }, i) => (
          <Section
            key={section.id}
            index={i + 1}
            title={section.title}
            {...(section.intro ? { intro: section.intro } : {})}
          >
            {content}
          </Section>
        ))}
      <div className="container" style={{ paddingBottom: 'var(--space-12)' }}>
        <DataTransparency product={product} />
      </div>
    </article>
  );
}
