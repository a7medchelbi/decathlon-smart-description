import { useState } from 'react';
import { imageUrl } from '../../services/media.ts';
import type { ColorVariant } from '../../types/product.ts';
import styles from './Hero.module.css';

interface GalleryProps {
  variant: ColorVariant;
}

/** Product images of the selected colour. Remount with `key` to reset on colour change. */
export function Gallery({ variant }: GalleryProps) {
  const [index, setIndex] = useState(0);
  const images = variant.images;
  const current = images[index] ?? images[0];
  const name = variant.label.value;

  if (!current) {
    return <div className={styles.galleryEmpty}>Aucune image fournie pour cette couleur.</div>;
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        <img
          src={imageUrl(current.value, 800)}
          alt={`${name} — vue ${index + 1} sur ${images.length}`}
          width={800}
          height={800}
          fetchPriority="high"
        />
      </div>
      {images.length > 1 && (
        <ul className={styles.thumbs} aria-label="Autres vues">
          {images.map((image, i) => (
            <li key={image.value}>
              <button
                type="button"
                className={styles.thumb}
                aria-label={`Afficher la vue ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                <img
                  src={imageUrl(image.value, 160)}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
