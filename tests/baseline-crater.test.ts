import { expectBaseline } from './replay';

// Dipisah per berkas supaya Vitest menjalankannya bersamaan.
expectBaseline([
  ['crater-normal', 1, 1, 21, false],
  ['crater-easy', 1, 0, 22, false]
]);
