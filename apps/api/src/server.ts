import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const port = env.PORT ?? 5000;
const app = createApp();

app.listen(port, () => {
  logger.info(`API listening on :${port}`);
});

