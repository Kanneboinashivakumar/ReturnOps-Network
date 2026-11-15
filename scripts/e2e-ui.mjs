// Browser E2E: customer voice journey -> technician verified repair -> customer passport.
// Usage: node --env-file=.env.local scripts/e2e-ui.mjs [baseUrl]
// Chromium's fake microphone plays smoke-output/tts.wav, so the real recorder -> WAV -> Prisma path runs.
import { chromium } from "playwright";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const PW = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";
const SHOTS = resolve("smoke-output/shots");
mkdirSync(SHOTS, { recursive: true });
const exe = process.env.CHROME_PATH || `${homedir()}/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe`;
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);

const browser = await chromium.launch({
  executablePath: exe,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${resolve("smoke-output/tts.wav")}`],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["microphone"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true });

async function login(email) {
  await page.goto(`${BASE}/login`);
  await page.fill("#email", email);
  await page.fill("#password", PW);
  await page.click("form button:has-text('Sign in')");
  await page.waitForURL(/\/(customer|technician|admin)/, { timeout: 60000 });
}

try {
  // --- Landing
  await page.goto(BASE); await shot("01-landing"); log("landing ok");

  // --- Customer
  await login("customer.demo@repairops.test");
  await page.waitForSelector("text=Ongoing Repairs"); await shot("02-dashboard"); log("dashboard ok");

  // Add appliance wizard
  await page.goto(`${BASE}/customer/appliances/new`);
  await page.fill("#brand", "LG (demo)"); await page.fill("#model", "FHM1207 (demo)"); await page.fill("#nickname", "Home Washer"); await page.fill("#capacity", "7 kg");
  await page.click("text=Continue");
  await page.fill("#purchase_date", "2024-02-10"); await page.fill("#warranty_expiry", "2027-02-10"); await page.fill("#retailer", "Demo Electronics");
  await page.click("text=Continue");
  await page.waitForSelector("text=Review"); await shot("03-review-add");
  await page.click("button:has-text('Add Appliance')");
  await page.waitForURL(/\/added$/, { timeout: 60000 }); await shot("04-registration-success"); log("appliance added");
  const applianceUrl = page.url();
  const applianceId = applianceUrl.split("/").at(-2);

  // Report a repair by voice
  await page.goto(`${BASE}/customer/report?appliance=${applianceId}`);
  await page.click("button[aria-label='Record voice']");
  await page.waitForTimeout(5000);
  await page.click("button[aria-label^='Stop recording']");
  await page.waitForSelector("#desc", { timeout: 60000 });
  const transcript = await page.inputValue("#desc");
  log("Prisma transcript in UI:", JSON.stringify(transcript));
  await page.fill("#title", "Water not draining");
  await shot("05-report-transcript");
  await page.click("button:has-text('Start AI Investigation')");
  await page.waitForURL(/\/investigate$/, { timeout: 60000 });
  const repairUrl = page.url().replace(/\/investigate$/, "");
  const repairId = repairUrl.split("/").at(-1);

  // First AI turn: wait for a Timbre audio chip
  await page.waitForSelector("text=Timbre (TTS)", { timeout: 120000 });
  await page.waitForSelector("text=Investigation Result");
  await shot("06-investigation-turn1"); log("AI turn 1 rendered with Timbre audio");
  // Answer one follow-up by typing, then hand off
  await page.fill("input[aria-label='Your answer']", "It is a front load machine. I hear a humming noise but no water drains.");
  await page.click("button[aria-label='Send answer']");
  await page.waitForFunction(() => document.querySelectorAll("audio").length >= 2, null, { timeout: 120000 });
  log("AI turn 2 rendered");
  await page.click("text=I've shared enough");
  await page.waitForSelector("text=Investigation complete", { timeout: 120000 });
  await shot("07-investigation-complete"); log("case brief generated");

  // Tracking
  await page.goto(repairUrl);
  await page.waitForSelector("text=Investigation Summary"); await shot("08-tracking"); log("tracking ok");

  // Schedule a visit
  await page.goto(`${repairUrl}/schedule`);
  await page.locator("button[aria-pressed]").nth(2).click(); // a future date
  await page.locator("button:has-text('11:00 AM')").click();
  await page.fill("#address", "Flat 1, Demo Street, Hyderabad (demo)");
  await page.click("button:has-text('Confirm Appointment')");
  await page.waitForURL(/scheduled=1/, { timeout: 60000 }); log("visit scheduled");

  // Other customer screens render
  for (const p of ["appliances", "repairs", "passport", "notifications", "help", "profile"]) {
    await page.goto(`${BASE}/customer/${p}`); await page.waitForLoadState("networkidle"); await shot(`09-customer-${p}`);
  }
  log("customer screens rendered");
  await page.goto(`${BASE}/customer/help`);
  await page.fill("#subject", "Demo ticket"); await page.fill("#message", "Testing the support ticket form end to end.");
  await page.click("button:has-text('Submit Ticket')"); await page.waitForSelector("text=submitted", { timeout: 30000 }); log("support ticket ok");

  // --- Technician
  await ctx.clearCookies();
  await login("technician.demo@repairops.test");
  await page.goto(`${BASE}/technician/jobs/${repairId}`);
  await page.waitForSelector("text=AI Case Brief"); await shot("10-tech-brief");
  await page.click("button:has-text('Accept Job')");
  await page.waitForSelector("button:has-text('Start Diagnosis')", { timeout: 30000 }); log("job accepted");
  await page.click("button:has-text('Start Diagnosis')");
  await page.waitForSelector("button:has-text('Start Repair')", { timeout: 30000 });
  const addLog = async (kind, text) => {
    await page.selectOption("select[aria-label='Entry type']", kind);
    await page.fill("textarea", text);
    await page.click("button:has-text('Add entry')");
    await page.waitForFunction(() => document.querySelector("textarea")?.value === "", null, { timeout: 30000 });
    await page.waitForSelector(`p:has-text("${text.slice(0, 25)}")`, { timeout: 30000 });
  };
  await addLog("observation", "Drain pump hums but does not pump; filter has a coin lodged in it.");
  await addLog("root_cause", "Coin and lint blocking the drain pump filter, jamming the impeller.");
  await page.click("button:has-text('Start Repair')");
  await page.waitForSelector("button:has-text('Repair Done')", { timeout: 30000 });
  await addLog("action", "Removed coin and lint, cleaned filter housing, tested pump.");
  await page.click("button:has-text('Repair Done')");
  await page.waitForSelector("text=Quality Verification", { timeout: 30000 });
  for (let i = 0; i < 5; i++) { await page.locator("button:has-text('Pass')").nth(i).click(); await page.waitForTimeout(1500); }
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Complete & Verify") && !b.disabled), null, { timeout: 30000 });
  await shot("11-tech-quality");
  await page.click("button:has-text('Complete & Verify')");
  await page.waitForSelector("text=Completed and verified", { timeout: 30000 }); log("repair completed & verified by technician");
  for (const p of ["", "/jobs", "/briefs", "/history", "/performance"]) { await page.goto(`${BASE}/technician${p}`); await page.waitForLoadState("networkidle"); await shot(`12-tech${p.replace("/", "-") || "-dashboard"}`); }

  // --- Customer sees result + passport
  await ctx.clearCookies();
  await login("customer.demo@repairops.test");
  await page.goto(repairUrl);
  await page.waitForSelector("text=Rate this repair"); await shot("13-customer-completed");
  await page.locator("button[aria-label='5 stars']").click();
  await page.click("button:has-text('Submit review')"); await page.waitForSelector("text=You rated this repair 5/5"); log("review ok");
  await page.goto(`${BASE}/customer/passport/${applianceId}`);
  await page.waitForSelector("text=Technician verified"); await shot("14-passport"); log("passport shows technician-verified entry");

  console.log("UI E2E PASSED", { repairId });
} catch (e) {
  await shot("zz-failure").catch(() => {});
  console.error("UI E2E FAILED:", e.message, "\nURL:", page.url());
  process.exitCode = 1;
} finally {
  if (errors.length) console.log("Browser errors:", errors.slice(0, 10));
  await browser.close();
}
