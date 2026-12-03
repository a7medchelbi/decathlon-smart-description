// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Guards the official dataset: the files must stay byte-identical to the
 * upstream repository (see SOURCE.md). If this fails, the raw data was edited.
 * Enrichment belongs in src/data/enrichment/, never in these files.
 */
const EXPECTED_SHA256: Record<string, string> = {
  'chaussettes.json': '907efab5ffca767a08bcf15c74221aa6750034edd2e7b04900146008d0b0ec7c',
  'velo.json': '31c124cbb6a26784fc6257708e2284b4de42899042da2445f6481e84ae83ed51',
};

function readRaw(fileName: string): Buffer {
  return readFileSync(fileURLToPath(new URL(`./${fileName}`, import.meta.url)));
}

describe('official dataset integrity', () => {
  for (const [fileName, expectedHash] of Object.entries(EXPECTED_SHA256)) {
    it(`${fileName} matches the upstream SHA-256 checksum`, () => {
      const actualHash = createHash('sha256').update(readRaw(fileName)).digest('hex');
      expect(actualHash).toBe(expectedHash);
    });

    it(`${fileName} is valid JSON`, () => {
      expect(() => JSON.parse(readRaw(fileName).toString('utf8'))).not.toThrow();
    });
  }
});
