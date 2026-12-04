/**
 * cPanel / Passenger startup for Next.js.
 * Must listen on process.env.PORT (assigned by the host).
 */
const { createServer } = require('http');
const next = require('next');

const port = Number(process.env.PORT) || 3000;
const app = next({
  dev: false,
  hostname: '0.0.0.0',
  port,
});
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => handle(req, res)).listen(port, '0.0.0.0', () => {
      console.log(`Vox Amoris web ready on port ${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start Next.js', err);
    process.exit(1);
  });
