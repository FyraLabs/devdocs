import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const OUT_DIR = "out";
const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const DUPLICATE_PAGES = new Set(["_not-found.html"]);

function isRedirect(htmlFile: string) {
  return readFileSync(join(OUT_DIR, htmlFile), "utf8").includes("NEXT_REDIRECT");
}

function toRoute(htmlFile: string) {
  const route = "/" + htmlFile.replace(/\.html$/, "").replace(/(^|\/)index$/, "");
  return route.length > 1 ? route.replace(/\/$/, "") : route;
}

function staticRoutes() {
  return readdirSync(OUT_DIR, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".html"))
    .filter((file) => !DUPLICATE_PAGES.has(file) && !isRedirect(file))
    .map(toRoute)
    .sort();
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  const report = violations.map((violation) => ({
    rule: `${violation.id} (${violation.impact}): ${violation.help}`,
    docs: violation.helpUrl,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")}\n${node.failureSummary}`),
  }));
  expect(report).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  // keep CI runs out of the Plausible stats
  await page.route("https://plausible.fyralabs.com/**", (route) => route.abort());
});

for (const route of staticRoutes()) {
  test(`${route} meets WCAG 2.2 AA`, async ({ page }) => {
    await page.goto(route, { waitUntil: "networkidle" });
    await expectAccessible(page);
  });
}

test("search dialog meets WCAG 2.2 AA", async ({ page }) => {
  await page.goto("/andaman", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /search/i }).filter({ visible: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await dialog.getByRole("combobox", { name: "Search" }).fill("anda");
  await expect(dialog.getByRole("option").first()).toBeVisible();
  await expectAccessible(page);
});

test("mobile sidebar meets WCAG 2.2 AA", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the sidebar is always open on desktop");
  await page.goto("/andaman", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open Sidebar" }).click();
  await expect(page.locator("#nd-sidebar-mobile")).toBeVisible();
  await expectAccessible(page);
});
