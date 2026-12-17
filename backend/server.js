const app = require('./src/app');
const { config } = require('./src/config/env');
const { closeDatabase } = require('./src/db/database');

const server = app.listen(config.port, () => {
  console.log(`SuDu AI Production Order API listening on http://localhost:${config.port}`);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
