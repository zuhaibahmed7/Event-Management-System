import { createApp } from './app.js';
import { getEnvConfig } from './config/env.js';

const env = getEnvConfig();
const app = createApp();

app.listen(env.port, () => {
  process.stdout.write(`CampusHub API listening on http://localhost:${env.port} (driver=${env.dbDriver})\n`);
});
