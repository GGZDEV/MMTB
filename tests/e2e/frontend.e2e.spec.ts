import { expect, test } from '@playwright/test'

test.describe('Site public', () => {
  test('la page d’accueil s’affiche', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle(/Montre moi ta bouille/)
    await expect(page.locator('h1').first()).toContainText('Les premiers jours passent vite.')
  })

  test('le formulaire refuse un envoi incomplet', async ({ page }) => {
    await page.goto('http://localhost:3000/#contact')
    await page.click('button[type=submit]')
    await expect(page.locator('.form-status--error')).toBeVisible()
  })
})
