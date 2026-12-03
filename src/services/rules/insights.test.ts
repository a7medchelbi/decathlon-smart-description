import { describe, expect, it } from 'vitest';
import { createContext } from '../normalize/common.ts';
import { buildCharts } from '../normalize/bikeCharts.ts';
import { rawProductSchema } from '../../types/raw.ts';
import { loadBike, loadSocks, RAW } from '../../test/fixtures.ts';
import { accessoryProjects, extractStandards, maintenanceRoutine } from './bikeInsights.ts';
import { labTestTopics, quotePacks } from './textileInsights.ts';

const bike = loadBike();
const socks = loadSocks();

describe('bike charts (transcribed official images)', () => {
  it('attaches geometry and fit rows that cite the dataset image', () => {
    expect(bike.geometry).toHaveLength(11);
    const stack = bike.geometry.find((row) => row.code === 'S');
    expect(stack?.values.M?.value).toBe(572);
    expect(stack?.values.M?.source).toEqual({
      kind: 'dataset',
      file: 'velo.json',
      path: 'models[0].medias.images.product[5].url',
    });
    expect(stack?.values.M?.note).toContain('transcrit');
    expect(bike.fitChart.map((r) => r.size)).toEqual(['XS', 'S', 'M', 'L', 'XL']);
    expect(bike.fitChart[2]?.inseamCm.value).toEqual({ min: 83.7, max: 87 });
  });

  it('records the conflict between text and chart height ranges', () => {
    const conflict = bike.conflicts.find((c) => c.field === 'taille du cycliste (cm)');
    expect(conflict?.candidates.map((c) => c.value)).toEqual([
      'Guide texte : XS 154–165, S 165–173, M 173–180, L 180–188, XL 188–200 cm',
      'Schéma officiel : XS 155–166, S 166–173, M 173–181, L 181–186, XL 186–196 cm',
    ]);
  });

  it('shows nothing when the transcription is invalid or the image is missing', () => {
    const raw = rawProductSchema.parse(RAW.velo);
    const ctx = createContext('velo', 'velo.json');
    expect(buildCharts(ctx, raw, { broken: true }).geometry).toEqual([]);
    const model = raw.models[0];
    if (!model) throw new Error('fixture without model');
    const withoutImages = {
      ...raw,
      models: [{ ...model, medias: { images: { product: [], context: [] } } }],
    };
    const charts = buildCharts(ctx, withoutImages);
    expect(charts.geometry).toEqual([]);
    expect(charts.fitChart).toEqual([]);
  });
});

describe('bike insights', () => {
  it('quotes standards verbatim from the dataset', () => {
    const standards = Object.fromEntries(
      extractStandards(bike).map((s) => [s.label, s.fact.value]),
    );
    expect(standards['Axe arrière']).toBe('Axe traversant arrière 12x142mm M12.x1.5');
    expect(standards['Boîtier de pédalier']).toBe('Boîtier de pédalier BSA 68mm');
    expect(standards['Tige de selle']).toBe('Diamètre : 27,2 mm');
  });

  it('only proposes accessory projects backed by a dataset sentence', () => {
    const projects = accessoryProjects(bike);
    expect(projects.map((p) => p.id)).toEqual(['tubeless', 'bikepacking', 'protection', 'pedales']);
    const tubeless = projects[0];
    expect(tubeless?.references.map((r) => r.reference.value)).toEqual(['8551979', '8363393']);
    expect(tubeless?.evidence[0]?.value).toContain('tubeless');
    for (const project of projects) {
      for (const fact of project.evidence) expect(fact.source.kind).toBe('dataset');
    }
  });

  it('builds the maintenance routine from the dataset advice', () => {
    const routine = maintenanceRoutine(bike);
    expect(routine.map((s) => s.when)).toEqual([
      'Avant chaque sortie',
      'Après chaque sortie',
      'Après le lavage',
      'Rangement',
    ]);
    expect(routine[0]?.actions[0]?.value).toContain('pression de vos pneus');
  });
});

describe('textile insights', () => {
  it('lists lab test topics', () => {
    expect(labTestTopics(socks).map((t) => t.value)).toEqual([
      'toxicologie',
      'résistance aux UV',
      'résistance à l’abrasion',
      'vieillissement accéléré',
      'résistance aux lavages répétés',
    ]);
  });

  it('quotes several packs with computed totals', () => {
    const offer = socks.variants[2]?.sizes[0];
    if (!offer) throw new Error('fixture without offer');
    const quote = quotePacks(offer, 3);
    expect(quote?.items.value).toBe(9);
    expect(quote?.total.value).toBe(11.97);
    expect(quote?.total.source.kind).toBe('computed');
    expect(quotePacks(offer, 0)).toBeUndefined();
  });
});
