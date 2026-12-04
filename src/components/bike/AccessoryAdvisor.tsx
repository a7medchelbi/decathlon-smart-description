import { useState } from 'react';
import {
  accessoryProjects,
  extractStandards,
  type ProjectInterest,
} from '../../services/rules/bikeInsights.ts';
import { isAvailable } from '../../types/fact.ts';
import type { BikeProduct } from '../../types/product.ts';
import { SourceBadge } from '../ui/SourceBadge.tsx';
import styles from '../tools/Tools.module.css';

const INTERESTS: { id: ProjectInterest; label: string }[] = [
  { id: 'tubeless', label: 'Tubeless' },
  { id: 'bikepacking', label: 'Bikepacking' },
  { id: 'performance', label: 'Performance' },
  { id: 'entretien', label: 'Entretien' },
];

interface AccessoryAdvisorProps {
  product: BikeProduct;
  /** Interests from the user profile (Phase 4) preselect the projects. */
  initialInterests?: readonly ProjectInterest[];
}

/** Contextual equipment recommendations, backed only by dataset sentences. */
export function AccessoryAdvisor({ product, initialInterests = [] }: AccessoryAdvisorProps) {
  const [interests, setInterests] = useState<ProjectInterest[]>([...initialInterests]);
  const projects = accessoryProjects(product);
  const standards = extractStandards(product);
  const toggle = (id: ProjectInterest) =>
    setInterests((list) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id]));
  const visible =
    interests.length === 0
      ? projects
      : projects.filter((p) => p.interests.some((i) => interests.includes(i)));

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <span className={styles.label} id="projet-label">
          Votre projet
        </span>
        <div className={styles.chips} role="group" aria-labelledby="projet-label">
          {INTERESTS.map((interest) => (
            <button
              key={interest.id}
              type="button"
              className={styles.chip}
              aria-pressed={interests.includes(interest.id)}
              onClick={() => toggle(interest.id)}
            >
              {interest.label}
            </button>
          ))}
        </div>
      </div>

      <p className={styles.muted} aria-live="polite">
        {visible.length} recommandation{visible.length > 1 ? 's' : ''} fondée
        {visible.length > 1 ? 's' : ''} sur la fiche officielle.
      </p>

      <ul className={`${styles.cards} ${styles.list}`}>
        {visible.map((project) => (
          <li key={project.id} className={styles.card} data-tilt="">
            <h3>{project.title}</h3>
            {project.evidence.map((fact) => (
              <p key={fact.value} className={styles.quote}>
                {fact.value.replace(/^-\s*/, '')}
                <SourceBadge source={fact.source} subject="Source de cette recommandation" />
              </p>
            ))}
            {project.references.length > 0 && (
              <div className={styles.sourceRow}>
                <span className={styles.muted}>Références citées :</span>
                {project.references.map((ref) => (
                  <span key={ref.reference.value} className={styles.pill}>
                    Réf. {ref.reference.value}
                  </span>
                ))}
              </div>
            )}
            {project.id === 'pedales' && (
              <p className={styles.hint}>
                La fiche ne cite aucune référence de pédales : aucun modèle n’est proposé.
              </p>
            )}
            {project.id === 'bikepacking' && isAvailable(product.maxTotalLoadKg) && (
              <p className={styles.hint}>
                Charge maximale cycliste + bagages : {product.maxTotalLoadKg.value} kg
                <SourceBadge
                  source={product.maxTotalLoadKg.source}
                  subject="Source de la charge maximale"
                />
              </p>
            )}
            {project.requirements.length > 0 && (
              <dl className={styles.dl}>
                {project.requirements.map((req) => (
                  <div key={req.label} style={{ display: 'contents' }}>
                    <dt>{req.label}</dt>
                    <dd>{req.fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>

      <details className={styles.panel}>
        <summary className={styles.label}>
          Standards et compatibilités du vélo ({standards.length})
        </summary>
        <dl className={styles.dl}>
          {standards.map((item) => (
            <div key={item.label} style={{ display: 'contents' }}>
              <dt>{item.label}</dt>
              <dd>
                {item.fact.value}
                <SourceBadge source={item.fact.source} subject={`Source : ${item.label}`} />
              </dd>
            </div>
          ))}
        </dl>
        <p className={styles.hint}>
          Les noms et prix des références citées ne figurent pas dans le jeu de données : ils ne
          sont pas affichés.
        </p>
      </details>
    </div>
  );
}
