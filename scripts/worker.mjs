// A case worker process for the chaos test: works through the benchmark queue against a durable FileStore.
// Usage: node scripts/worker.mjs <dir> <n> [slowMs]
import { benchmarkSet } from "../core/fixtures.mjs";
import { runCase } from "../core/pipeline.mjs";
import { FileStore } from "../core/node-store.mjs";
const [dir, n = "40", slow = "15"] = process.argv.slice(2);
const store = new FileStore(dir);
for (const c of benchmarkSet(+n, 4242)) {
  const ev = await store.events(c.id);
  if (ev.some((e) => e.type === "done")) continue;
  await runCase(c, { store, lyzr: null, slowMs: +slow, chaos: process.env.CHAOS_DOWN ? { down: process.env.CHAOS_DOWN.split(",") } : {} });
  process.stdout.write(".");
}
console.log("\nworker finished");
