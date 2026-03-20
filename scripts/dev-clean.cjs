const { rmSync } = require("node:fs");
const { join } = require("node:path");
const { spawn } = require("node:child_process");

const projectRoot = process.cwd();
const distDir = process.env.NEXT_DIST_DIR || ".next-playwright";
const nextDir = join(projectRoot, distDir);

try {
  rmSync(nextDir, {
    recursive: true,
    force: true,
  });
} catch (error) {
  if (error && error.code !== "ENOENT") {
    throw error;
  }
}

const child = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "dev"],
  {
    cwd: projectRoot,
    env: {
      ...process.env,
      NEXT_DIST_DIR: distDir,
    },
    stdio: "inherit",
  },
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }

  process.exit(code ?? 0);
});
