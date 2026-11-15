// Browser E2E for the Institution/Admin workspace: pages render from real data; admin assigns a ready case
// to the demo technician, and the technician then sees it in My Jobs.
// Prereq: at least one repair in "ready_for_technician" (run scripts/e2e-journey.mjs first).
import { chromium } from "playwright";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const PW = process.env.DEMO_PASSWORD || "RepairOps#Demo2026";
const SHOTS = resolve("smoke-output/shots");
mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || `${homedir()}/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe` });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const login = async (email) => {
  await page.goto(`${BASE}/login`); await page.fill("#email", email); await page.fill("#password", PW);
  await page.click("form button:has-text('Sign in')"); await page.waitForURL(/\/(admin|technician|customer)/, { timeout: 60000 });
};
try {
  await login("admin.demo@repairops.test");
  for (const p of ["", "/requests", "/technicians", "/assets", "/quality", "/notifications", "/profile"]) {
    await page.goto(`${BASE}/admin${p}`); await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${SHOTS}/20-admin${p.replace("/", "-") || "-dashboard"}.png`, fullPage: true });
  }
  console.log("PASS admin pages rendered");
  await page.goto(`${BASE}/admin/requests?tab=unassigned`);
  const row = page.locator("tbody tr").first();
  const code = (await row.locator("td").first().innerText()).match(/RP-\d+/)?.[0];
  if (!code) throw new Error("no unassigned repair available — run e2e-journey.mjs first");
  const techName = process.env.E2E_TECH_NAME || "Ravi Kumar";
  await page.locator("select[aria-label='Assign technician']").first().selectOption({ label: techName });
  await page.waitForFunction((c) => ![...document.querySelectorAll("tbody tr")].some((tr) => tr.textContent.includes(c)), code, { timeout: 30000 });
  console.log("PASS admin assigned", code, "to", techName, "");
  await ctx.clearCookies();
  await login("technician.demo@repairops.test");
  await page.goto(`${BASE}/technician/jobs?tab=active`);
  await page.waitForSelector(`text=${code}`, { timeout: 30000 });
  console.log("PASS technician sees", code, "in My Jobs");
  console.log("ADMIN E2E PASSED");
} catch (e) {
  await page.screenshot({ path: `${SHOTS}/zz-admin-failure.png`, fullPage: true }).catch(() => {});
  console.error("ADMIN E2E FAILED:", e.message, page.url()); process.exitCode = 1;
} finally {
  if (errors.length) console.log("page errors:", errors.slice(0, 5));
  await browser.close();
}
