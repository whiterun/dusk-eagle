import { expectBaseline } from './replay';

// Dipisah per berkas supaya Vitest menjalankannya bersamaan.
expectBaseline([
  ['crater-hard', 1, 2, 23, false],
  ['crater-god', 1, 2, 24, true]
]);
