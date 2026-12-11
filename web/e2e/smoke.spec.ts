import { expect, test } from "@playwright/test";

// Go engine compiled to WebAssembly, loaded in the Web Worker, driven from the React UI. Offline: uses a bundled example.
test("completeness runs on the WebAssembly engine", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => m.text().includes("Content-Security-Policy") && violations.push(m.text()));

  await page.goto("./#/");
  await expect(page.getByText(/aibomgen-cli v\d/)).toBeVisible({ timeout: 30_000 });

  await page.getByRole("tab", { name: "Completeness" }).click();
  const panel = page.getByRole("tabpanel");
  await panel.getByRole("button", { name: "Example AIBOM" }).click();
  await panel.getByRole("button", { name: "Check completeness" }).click();

  await expect(panel.getByText(/^Completeness \d+%\./)).toBeAttached();
  await expect(panel.getByText("aibomgen-cli completeness bert-base-uncased.aibom.cdx.json")).toBeVisible();
  expect(violations).toEqual([]);
});
