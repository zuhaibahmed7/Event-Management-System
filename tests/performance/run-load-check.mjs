import { createApp } from '../../server/app.js';
import { resetMemoryState } from '../../server/data-access/memory-store.js';

const CONCURRENT_USERS = 50;
const ITERATIONS_PER_USER = 3;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

async function timedRequest(url, options = {}) {
  const start = performance.now();
  try {
    const res = await fetch(url, options);
    await res.arrayBuffer();
    return { ok: res.ok, status: res.status, ms: performance.now() - start };
  } catch {
    return { ok: false, status: 0, ms: performance.now() - start };
  }
}

async function main() {
  resetMemoryState();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const samples = [];
    const runUser = async () => {
      for (let i = 0; i < ITERATIONS_PER_USER; i += 1) {
        samples.push(await timedRequest(`${baseUrl}/api/events?query=Security`));
        samples.push(
          await timedRequest(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: 'ayesha.tariq@students.iba-suk.edu.pk',
              password: 'campus2026',
            }),
          })
        );
      }
    };

    await Promise.all(Array.from({ length: CONCURRENT_USERS }, runUser));

    const durations = samples.map((s) => s.ms).sort((a, b) => a - b);
    const failures = samples.filter((s) => !s.ok).length;
    const avgMs = durations.reduce((acc, v) => acc + v, 0) / durations.length;
    const p90Ms = percentile(durations, 90);
    const maxMs = durations[durations.length - 1];
    const errorRatePct = (failures / samples.length) * 100;

    console.log(
      JSON.stringify(
        {
          concurrentUsers: CONCURRENT_USERS,
          totalRequests: samples.length,
          failures,
          errorRatePct: Number(errorRatePct.toFixed(2)),
          avgResponseMs: Number(avgMs.toFixed(2)),
          p90ResponseMs: Number(p90Ms.toFixed(2)),
          maxResponseMs: Number(maxMs.toFixed(2)),
          targetMet: p90Ms < 3000 && errorRatePct < 1,
        },
        null,
        2
      )
    );

    if (p90Ms >= 3000 || errorRatePct >= 1) {
      process.exitCode = 1;
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main();
