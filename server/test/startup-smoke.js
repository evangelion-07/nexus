import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const here = dirname(fileURLToPath(import.meta.url));
const serverEntry = resolve(here, "../src/server.js");
const mongo = await MongoMemoryServer.create();
const portProbe = net.createServer();
await new Promise((resolveListen, reject) => {
  portProbe.once("error", reject);
  portProbe.listen(0, "127.0.0.1", resolveListen);
});
const port = portProbe.address().port;
await new Promise((resolveClose, reject) => portProbe.close((error) => error ? reject(error) : resolveClose()));

let child;
let output = "";
try {
  child = spawn(process.execPath, [serverEntry], {
    cwd: here,
    env: {
      PATH: process.env.PATH,
      Path: process.env.Path,
      SystemRoot: process.env.SystemRoot,
      WINDIR: process.env.WINDIR,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
      NODE_ENV: "test",
      PORT: String(port),
      CLIENT_URL: "http://127.0.0.1:5173",
      MONGO_URI: mongo.getUri(),
      JWT_SECRET: "startup-smoke-secret-that-is-not-used-outside-this-test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (chunk) => { output += chunk.toString(); });
  child.stderr.on("data", (chunk) => { output += chunk.toString(); });

  let response;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Server exited before becoming ready. ${output}`);
    try {
      response = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(800) });
      break;
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 250));
    }
  }
  if (!response?.ok) throw new Error(`Server did not become healthy in time. ${output}`);
  const health = await response.json();
  if (health.data?.database !== "connected") throw new Error("Health endpoint did not report the test database as connected.");
  console.log("Startup smoke passed: API process connected to an isolated MongoDB instance and served /api/health.");
} finally {
  if (child && child.exitCode === null) {
    child.kill();
    await new Promise((resolveExit) => child.once("exit", resolveExit));
  }
  await mongo.stop();
}
