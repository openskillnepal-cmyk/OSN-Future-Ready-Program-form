import { config as loadEnv } from "dotenv";
import { expect, test } from "@playwright/test";
import { getPrisma } from "@/lib/db/prisma";

loadEnv({ path: ".env.test.local", override: true });

const TEST_MOBILE = "9866554433";

test.describe("Playwright Browser, Responsive & Bilingual UI Tests", () => {
  let createdRef = "";

  test.afterAll(async () => {
    const prisma = getPrisma();
    if (createdRef) {
      await prisma.application.deleteMany({
        where: { referenceNumber: createdRef },
      });
    }
    await prisma.applicant.deleteMany({
      where: { mobileNumber: TEST_MOBILE },
    });
  });

  test("renders desktop & mobile viewports without overflow and toggles EN/NE", async ({
    page,
  }) => {
    // Desktop viewport
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "OSN Future Ready Programme 2026" })
    ).toBeVisible();
    await expect(
      page.getByText("Understand AI. Learn to Think with AI.")
    ).toBeVisible();
    await expect(
      page.getByText("Build with AI. Turn Ideas into Solutions.")
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Apply for 2026 Cohort/i }).first()
    ).toHaveAttribute("href", "/apply");

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(desktopOverflow).toBe(false);

    // Language toggle to Nepali
    await page.getByRole("button", { name: "Switch to Nepali" }).click();
    await expect(
      page.getByRole("heading", { name: "ओएसएन फ्युचर रेडी कार्यक्रम २०२६" })
    ).toBeVisible();
    await expect(
      page.getByText("एआई बुझ्नुहोस्। एआईसँग सोच्न सिक्नुहोस्।")
    ).toBeVisible();
    await expect(
      page.getByText("एआईबाट निर्माण गर्नुहोस्। विचारलाई समाधानमा बदल्नुहोस्।")
    ).toBeVisible();

    // Switch back to English
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(
      page.getByRole("heading", { name: "OSN Future Ready Programme 2026" })
    ).toBeVisible();

    // Mobile viewport
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(mobileOverflow).toBe(false);
  });

  test("completes minor guardian-consent application, status lookup, and admin navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/apply");

    // Fill minor DOB (<18) to trigger dynamic guardian section
    const inputs = page.locator("form input, form select, form textarea");
    await expect(inputs.first()).toBeVisible();

    await page.locator('input[type="text"]').nth(0).fill("Browser Test Minor");
    await page.locator('input[type="date"]').fill("2011-06-10");
    await page.locator('input[type="tel"]').nth(0).fill(TEST_MOBILE);
    await page.locator('input[type="email"]').fill("browser-minor@example.com");
    await page.locator('input[type="text"]').nth(1).fill("05-02-80-00111");
    await page.locator('input[type="text"]').nth(2).fill("Browser Father");
    await page.locator('input[type="text"]').nth(3).fill("Browser Mother");
    await page.locator('input[type="text"]').nth(4).fill("Browser Grandfather");
    await page.locator("select").nth(0).selectOption("4");
    await page
      .locator('input[placeholder*="Grade 11"]')
      .fill("Grade 10 Student");
    await page
      .locator("textarea")
      .fill("I want to learn AI foundations and build useful micro-tools.");

    // Verify dynamic guardian section appeared
    await expect(
      page.getByText("4. Guardian Contact & Consent (Required for Under 18)")
    ).toBeVisible();

    // Fill guardian details & consent
    await page.locator('section:has-text("Guardian Contact") input[type="text"]').fill("Parent Name");
    await page.locator('section:has-text("Guardian Contact") input[type="tel"]').fill("9855443322");
    await page.locator('input[type="checkbox"]').check();

    await page.getByRole("button", { name: "Submit Application" }).click();

    await expect(
      page.getByText("Application Submitted Successfully")
    ).toBeVisible();
    const refText = await page.locator("p.font-mono").innerText();
    createdRef = refText.trim();
    expect(createdRef).toMatch(/^OSN-2026-[A-Z0-9]{6}$/);

    // Verify Status Lookup
    await page.goto("/application-status");
    await page.locator('input[placeholder*="OSN-2026"]').fill(createdRef);
    await page.locator('input[placeholder*="98XXXXXXXX"]').fill(TEST_MOBILE);
    await page.getByRole("button", { name: "View Status" }).click();
    await expect(page.getByText("Browser Test Minor")).toBeVisible();

    // Verify Admin Login & Dashboard Navigation
    await page.goto("/admin");
    await page
      .getByRole("button", { name: "Sign in as Development Admin" })
      .click();
    await expect(page.getByText("OSN Admin Dashboard")).toBeVisible();

    await page.getByRole("button", { name: "Applications" }).click();
    await expect(
      page.getByPlaceholder("Search name, reference, mobile...")
    ).toBeVisible();

    await page.getByRole("button", { name: "Cohorts" }).click();
    await expect(page.getByText("Urlabari Physical Training Cohort 2026")).toBeVisible();

    await page.getByRole("button", { name: "Settings" }).click();
    await expect(
      page.getByRole("button", { name: "Save Bilingual Settings" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Audit Log" }).click();
    await expect(page.getByText("DEV_ADMIN_LOGIN").first()).toBeVisible();
  });
});
