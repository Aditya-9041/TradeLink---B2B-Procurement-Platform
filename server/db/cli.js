import { pgEngine } from './engine.js';
import { seedDatabase } from './seed.js';

const cmd = process.argv[2] || 'init';

async function main() {
  await pgEngine.init();
  const forceReset = cmd === 'reset';
  const res = await seedDatabase(pgEngine, { forceReset });
  const info = pgEngine.getEngineInfo();
  console.log(`[DB:${cmd}] Driver=${info.driver} (${info.targetDialect}), seeded=${res.seeded}`);
  await pgEngine.close();
}

main().catch((err) => {
  console.error('[DB CLI Error]', err);
  process.exit(1);
});
