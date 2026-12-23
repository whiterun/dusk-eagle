import { expectBaseline } from './replay';

// Dipisah per berkas supaya Vitest menjalankannya bersamaan.
expectBaseline([
  ['islands-normal', 0, 1, 11, false],
  ['islands-hard', 0, 2, 12, false],
  ['islands-god', 0, 1, 13, true]
]);
