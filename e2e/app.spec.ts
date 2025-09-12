import { test, expect } from '@playwright/test'

test.describe('GridBench Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // Wait for the app to initialize
    await page.waitForSelector('.titlebar', { timeout: 10_000 })
  })

  test('app launches with title bar and status bar', async ({ page }) => {
    // Title bar should be present
    await expect(page.locator('.titlebar')).toBeVisible()

    // Status bar should be present
    await expect(page.locator('.statusbar')).toBeVisible()

    // App title text should be visible
    await expect(page.locator('.titlebar-title')).toContainText('GridBench')

    // Version in status bar
    await expect(page.locator('.statusbar')).toContainText('v1.0.0')
  })

  test('model selector panel is present', async ({ page }) => {
    // Left sidebar with model selector should be visible
    await expect(page.locator('.sidebar')).toBeVisible()
  })

  test('prompt panel is present with input fields', async ({ page }) => {
    // Prompt textarea should exist
    const promptArea = page.locator('textarea').first()
    await expect(promptArea).toBeVisible()

    // Run Benchmark button should exist (disabled when no models selected)
    const runBtn = page.getByRole('button', { name: /Run Benchmark/i })
    await expect(runBtn).toBeVisible()
    await expect(runBtn).toBeDisabled()
  })

  test('output panel shows empty state', async ({ page }) => {
    // Empty state message should show
    await expect(page.getByText('Select models and enter a prompt')).toBeVisible()
  })

  test('window controls are present', async ({ page }) => {
    // Should have 4 window buttons: info, settings, minimize, maximize, close
    const titlebarBtns = page.locator('.titlebar-btn')
    const count = await titlebarBtns.count()
    expect(count).toBeGreaterThanOrEqual(3)
  })

  test('opening settings modal works', async ({ page }) => {
    // Click settings button
    const settingsBtn = page.locator('.titlebar-btn').filter({ hasText: '⚙' }).first()
    await settingsBtn.click()

    // Settings modal should appear
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

    // Endpoint fields should be present
    await expect(page.getByText('Ollama')).toBeVisible()
    await expect(page.getByText('BetterClaw')).toBeVisible()
    await expect(page.getByText('Claude-Proxy')).toBeVisible()
  })

  test('opening about modal works', async ({ page }) => {
    // Click info button
    const infoBtn = page.locator('.titlebar-btn').filter({ hasText: 'ⓘ' }).first()
    await infoBtn.click()

    // About modal should appear
    await expect(page.getByText('GridBench')).toBeVisible()
    await expect(page.getByText('AI Benchmarking Workbench')).toBeVisible()
  })

  test('history panel toggle works', async ({ page }) => {
    // History button should exist
    const historyBtn = page.getByRole('button', { name: /History/i })
    await expect(historyBtn).toBeVisible()

    // Click to open
    await historyBtn.click()

    // History drawer should open with search
    await expect(page.getByPlaceholder('Search prompts')).toBeVisible()
    await expect(page.getByText('Session History')).toBeVisible()
  })
})
