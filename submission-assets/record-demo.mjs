/**
 * Record MossKeep demo walkthrough for DoraHacks / YouTube.
 * Output: mosskeep-demo.webm (+ mp4 via ffmpeg)
 */
import { chromium } from "playwright";
import { readdirSync, rmSync, renameSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = __dirname;
const LOCAL_DEMO = pathToFileURL(join(__dirname, "demo.html")).href;
const GITHUB = "https://github.com/huolongluo/mosskeep";
const ONBOARDING =
  "https://github.com/huolongluo/mosskeep/blob/main/ONBOARDING.md";
const TX =
  "https://sepolia.basescan.org/tx/0xad3061ead2b0f37e02f6c13aa653ec602565b9a2797e3f96fcd2346486d8fdda";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const tmpDir = join(OUT_DIR, ".demo-record-tmp");
  await mkdir(tmpDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: { dir: tmpDir, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();

  const caption = async (text) => {
    await page.evaluate((t) => {
      let c = document.getElementById("demo-caption");
      if (!c) {
        c = document.createElement("div");
        c.id = "demo-caption";
        c.style.cssText =
          "position:fixed;left:24px;bottom:24px;z-index:99999;max-width:78%;" +
          "padding:12px 16px;border-radius:10px;background:rgba(6,12,22,.92);" +
          "color:#f4f7fb;font:600 18px/1.35 ui-sans-serif,system-ui;" +
          "box-shadow:0 8px 28px rgba(0,0,0,.35);border:1px solid rgba(61,214,140,.35)";
        document.body.appendChild(c);
      }
      c.textContent = t;
    }, text);
  };

  await page.goto(LOCAL_DEMO, { waitUntil: "load", timeout: 30000 });
  await caption("MossKeep — agents decide; KeeperHub is the last mile");
  await sleep(6500);
  await caption("Policy → simulate → broadcast (agent never holds keys)");
  await sleep(5500);

  await page.goto(GITHUB, { waitUntil: "domcontentloaded", timeout: 90000 });
  await caption("Open source: github.com/huolongluo/mosskeep");
  await sleep(4500);
  await page.mouse.wheel(0, 420);
  await sleep(2500);

  await page.goto(ONBOARDING, { waitUntil: "domcontentloaded", timeout: 90000 });
  await caption("Onboarding UX bounty — zero → first KeeperHub tx teardown");
  await sleep(5000);
  await page.mouse.wheel(0, 360);
  await sleep(2000);

  await page.goto(TX, { waitUntil: "domcontentloaded", timeout: 90000 });
  await caption("Base Sepolia proof — executed via KeeperHub Direct Execution");
  await sleep(7000);
  await page.mouse.wheel(0, 480);
  await sleep(3000);

  await page.goto(LOCAL_DEMO, { waitUntil: "load", timeout: 30000 });
  await caption("MossKeep · Agents Onchain — Grand Prize + Onboarding UX bounty");
  await sleep(5000);

  await context.close();
  await browser.close();

  const files = readdirSync(tmpDir).filter((f) => f.endsWith(".webm"));
  if (!files.length) throw new Error("No webm recorded");
  const webmPath = join(OUT_DIR, "mosskeep-demo.webm");
  renameSync(join(tmpDir, files[0]), webmPath);

  const mp4Path = join(OUT_DIR, "mosskeep-demo.mp4");
  const ff = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      webmPath,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      mp4Path,
    ],
    { encoding: "utf8" },
  );
  if (ff.status !== 0) {
    console.error(ff.stderr?.slice(-800));
    console.log("webm ready:", webmPath);
  } else {
    console.log("mp4 ready:", mp4Path);
    console.log("webm ready:", webmPath);
  }

  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
