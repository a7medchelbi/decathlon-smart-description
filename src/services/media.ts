const DECATHLON_CDN = 'https://contents.mediadecathlon.com/';

/**
 * Resized image URL. The Decathlon media CDN serves resized images with
 * `?format=auto&f=<w>x<h>` (checked: the original is ~1.6 MB, 800x800 ~46 kB).
 * Other hosts are returned unchanged.
 */
export function imageUrl(url: string, size: number): string {
  if (!url.startsWith(DECATHLON_CDN)) return url;
  return `${url}?format=auto&f=${size}x${size}`;
}
