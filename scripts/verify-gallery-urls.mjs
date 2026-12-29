import { spawn } from "node:child_process";
import fs from "node:fs";

const source = fs.readFileSync("src/prototype/manifest.ts", "utf8");
const hrefs = [...source.matchAll(/href: "(\/prototype\/gallery\/[^"]+)"/g)].map((match) => match[1]);
if (hrefs.length !== 136) {
  throw new Error(`expected 136 hrefs, found ${hrefs.length}`);
}

const port = 3010;
const child = spawn("npx", ["next", "start", "-p", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
  shell: true,
});

function waitForReady() {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("server start timeout")), 60000);
    const onData = (chunk) => {
      const text = String(chunk);
      if (text.includes("Ready") || text.includes("started")) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
  });
}

async function check(path) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    headers: { accept: "text/html", "user-agent": "block-10-gallery-verifier" },
  });
  const body = await response.text();
  return { path, status: response.status, body };
}

try {
  await waitForReady();
  const failures = [];
  for (const href of hrefs) {
    const result = await check(href);
    if (
      result.status !== 200 ||
      !(result.body.includes("Loading gallery state") || result.body.includes(href) || result.body.includes("Gallery index"))
    ) {
      failures.push(`${href} -> ${result.status}`);
    }
  }
  const unknown = await check("/prototype/gallery/01-app-entry/not-a-state");
  if (
    unknown.status !== 404 &&
    !unknown.body.includes("Unknown gallery state") &&
    !unknown.body.includes("NEXT_HTTP_ERROR_FALLBACK;404")
  ) {
    failures.push(`unknown state was not rejected, status ${unknown.status}`);
  }
  const v11 = await check("/prototype/gallery/26-dashboard/success");
  if (
    v11.status !== 404 &&
    !v11.body.includes("Unknown gallery state") &&
    !v11.body.includes("NEXT_HTTP_ERROR_FALLBACK;404")
  ) {
    failures.push(`V1.1 route was not rejected, status ${v11.status}`);
  }
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(`verified ${hrefs.length} gallery URLs`);
  }
} finally {
  if (process.platform === "win32" && child.pid) {
    spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill();
  }
}
