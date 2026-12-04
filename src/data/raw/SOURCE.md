# Official dataset — provenance

These files are an **unmodified copy** of the official challenge dataset.
Never edit them: corrections and additions go in `src/data/enrichment/`
(each fact with its source URL and retrieval date).

| Field               | Value                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Upstream repository | https://github.com/Weamix/nuit_info_2026_decathlon_smart_description                                                |
| Upstream commit     | `c3f9b652a23d4e0906944e910de85cfc92f139a4` (2026-12-02, "feat : initialize README with the challenge informations") |
| Copied on           | 2026-12-03                                                                                                          |
| Copy method         | `git show c3f9b65:<file>` (exact upstream bytes, LF line endings)                                                   |
| Challenge           | https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18                                              |

| File               | Product                                                        | Bytes  | SHA-256                                                            |
| ------------------ | -------------------------------------------------------------- | ------ | ------------------------------------------------------------------ |
| `chaussettes.json` | Chaussettes de sport hautes RS 100 (supermodel 300219)         | 212140 | `907efab5ffca767a08bcf15c74221aa6750034edd2e7b04900146008d0b0ec7c` |
| `velo.json`        | Vélo gravel SRAM Apex 1x12v, GRVL AF Beige (supermodel 342976) | 158574 | `31c124cbb6a26784fc6257708e2284b4de42899042da2445f6481e84ae83ed51` |

Dataset export date (`freshness.loaderUpdateDate`): 2026-11-16. Prices and
stock are a snapshot of that date, not live data.

`.gitattributes` marks these files `-text` so Git never converts their line
endings, and `dataset.test.ts` fails if a checksum changes.
