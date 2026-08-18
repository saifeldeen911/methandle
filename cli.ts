#!/usr/bin/env node

import { createRequire } from 'node:module';
import { formatCliError, main } from './src/cli';

const { register } = createRequire(__filename)('tsx/cjs/api') as { register: () => void };
register();

void main().catch((error: unknown) => {
  console.error(formatCliError(error));
  process.exitCode = 1;
});
