import { test, expect } from '@playwright/test'
import { apiTestData } from './helpers/api-test-data.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

test('Saves default parameters for the year the user chose', async ({
  page
}) => {
  await signInAs(page, userWithRole, '/ChangeFinancialYear')
  await page.getByRole('radio', { name: '2025 to 2026', exact: true }).check()
  await page.getByRole('button', { name: 'Set financial year' }).click()
  await expect(page.getByText('Financial year 2025 to 2026')).toBeVisible()

  await page.goto('/DefaultParametersUploadFile')
  await page
    .getByLabel('Choose file')
    .setInputFiles(apiTestData('defaultParams.csv'))
  await page.getByRole('button', { name: 'Upload file' }).click()

  await expect(
    page.getByRole('heading', {
      name: /Calculator parameters saved for 2025 to 2026/
    })
  ).toBeVisible({ timeout: 30_000 })

  await page
    .getByRole('button', { name: 'View default calculator parameters' })
    .click()
  await expect(page.getByText('Financial year 2025 to 2026')).toBeVisible()
  await expect(
    page.getByText('Last updated by Journey Test User')
  ).toBeVisible()
})
