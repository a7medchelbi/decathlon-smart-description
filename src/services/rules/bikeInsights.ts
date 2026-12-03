import type { Fact } from '../../types/fact.ts';
import type { AccessoryReference, BikeProduct } from '../../types/product.ts';
import { findSentence } from '../parsers/text.ts';

/** First sentence matching `pattern` in the section whose title matches `title`. */
export function sectionSentence(
  product: BikeProduct,
  title: RegExp,
  pattern: RegExp,
): Fact<string> | undefined {
  const section = product.sections.find((s) => title.test(s.title.value));
  if (!section) return undefined;
  const sentence = findSentence(section.body.value, pattern);
  return sentence ? { value: sentence, source: section.body.source } : undefined;
}

/** Text of a maintenance / storage field sentence. */
function fieldSentence(fact: Fact<string> | undefined, pattern: RegExp): Fact<string> | undefined {
  if (!fact) return undefined;
  const sentence = findSentence(fact.value, pattern);
  return sentence ? { value: sentence, source: fact.source } : undefined;
}

export interface StandardItem {
  readonly label: string;
  readonly fact: Fact<string>;
}

const STANDARDS: readonly { label: string; title: RegExp; pattern: RegExp }[] = [
  { label: 'Axe avant', title: /ROUES/i, pattern: /Axe traversant avant/i },
  { label: 'Axe arrière', title: /ROUES/i, pattern: /Axe traversant arrière/i },
  { label: 'Jantes', title: /ROUES/i, pattern: /Largeur interne/i },
  { label: 'Pneus compatibles', title: /ROUES/i, pattern: /largeur minimum/i },
  { label: 'Tubeless', title: /ROUES/i, pattern: /Tubeless ready/i },
  { label: 'Disques de frein', title: /FREINAGE/i, pattern: /Disques/i },
  { label: 'Boîtier de pédalier', title: /TRANSMISSION/i, pattern: /Boîtier de pédalier/i },
  { label: 'Cassette', title: /TRANSMISSION/i, pattern: /^Cassette/i },
  { label: 'Chaîne', title: /TRANSMISSION/i, pattern: /^Chaîne/i },
  { label: 'Cintre', title: /POSTE DE PILOTAGE/i, pattern: /diamètre/i },
  { label: 'Tige de selle', title: /^POSITION/i, pattern: /^Diamètre/i },
  { label: 'Garde-boue et porte-bagage', title: /FOURCHE/i, pattern: /garde boue/i },
  { label: 'Fixations de fourche', title: /FOURCHE/i, pattern: /inserts/i },
];

/** Standards and compatibilities, quoted verbatim from the dataset. */
export function extractStandards(product: BikeProduct): StandardItem[] {
  return STANDARDS.flatMap(({ label, title, pattern }) => {
    const fact = sectionSentence(product, title, pattern);
    return fact ? [{ label, fact }] : [];
  });
}

export type ProjectInterest = 'tubeless' | 'bikepacking' | 'performance' | 'entretien';

export interface AccessoryProject {
  readonly id: string;
  /** UI title of the rider's project (not a product fact). */
  readonly title: string;
  readonly interests: readonly ProjectInterest[];
  /** Dataset sentences that justify the recommendation. */
  readonly evidence: readonly Fact<string>[];
  readonly references: readonly AccessoryReference[];
  /** Dataset compatibility facts relevant to the project. */
  readonly requirements: readonly StandardItem[];
}

/**
 * Accessory recommendations built only from what the dataset states: each
 * project is shown only if the dataset sentence supporting it exists.
 */
export function accessoryProjects(product: BikeProduct): AccessoryProject[] {
  const standards = extractStandards(product);
  const standard = (label: string) => standards.filter((s) => s.label === label);
  const refs = (...codes: string[]) =>
    product.accessoryReferences.filter((r) => codes.includes(r.reference.value));
  const present = (...facts: (Fact<string> | undefined)[]) =>
    facts.filter((f): f is Fact<string> => f !== undefined);

  const projects: AccessoryProject[] = [
    {
      id: 'tubeless',
      title: 'Passer en tubeless',
      interests: ['tubeless', 'performance'],
      evidence: present(sectionSentence(product, /PNEUS/i, /tubeless/i)),
      references: refs('8551979', '8363393'),
      requirements: [...standard('Tubeless'), ...standard('Pneus compatibles')],
    },
    {
      id: 'bikepacking',
      title: 'Partir en bikepacking',
      interests: ['bikepacking'],
      evidence: present(
        sectionSentence(product, /FOURCHE/i, /inserts/i),
        sectionSentence(product, /FOURCHE/i, /garde boue/i),
      ),
      references: [],
      requirements: [...standard('Pneus compatibles')],
    },
    {
      id: 'protection',
      title: 'Protéger le cadre avec des sacoches',
      interests: ['bikepacking', 'entretien'],
      evidence: present(sectionSentence(product, /PROTECTION DU CADRE/i, /sacoches/i)),
      references: refs('8486947'),
      requirements: [],
    },
    {
      id: 'pedales',
      title: 'Passer aux pédales automatiques',
      interests: ['performance'],
      evidence: present(sectionSentence(product, /PETITES CHOSES/i, /pédales automatiques/i)),
      references: [],
      requirements: [],
    },
  ];
  return projects.filter((project) => project.evidence.length > 0);
}

export interface MaintenanceStep {
  /** UI label of the moment (not a product fact). */
  readonly when: string;
  readonly actions: readonly Fact<string>[];
}

/** Maintenance routine assembled from the dataset's own advice sentences. */
export function maintenanceRoutine(product: BikeProduct): MaintenanceStep[] {
  const maintenance = 'value' in product.care.maintenance ? product.care.maintenance : undefined;
  const storage = 'value' in product.care.storage ? product.care.storage : undefined;
  const advice = /CONSEILS D'ENTRETIEN/i;
  const steps: { when: string; actions: (Fact<string> | undefined)[] }[] = [
    { when: 'Avant chaque sortie', actions: [sectionSentence(product, advice, /avant chacune/i)] },
    {
      when: 'Après chaque sortie',
      actions: [
        sectionSentence(product, advice, /après chaque sortie/i),
        sectionSentence(product, advice, /haute pression/i),
      ],
    },
    { when: 'Après le lavage', actions: [fieldSentence(maintenance, /chiffon sec/i)] },
    { when: 'Rangement', actions: [fieldSentence(maintenance, /Lubrifiez/i), storage] },
  ];
  return steps
    .map((step) => ({
      when: step.when,
      actions: step.actions.filter((a): a is Fact<string> => a !== undefined),
    }))
    .filter((step) => step.actions.length > 0);
}
