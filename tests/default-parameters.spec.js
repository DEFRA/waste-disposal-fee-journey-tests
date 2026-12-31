import { test, expect } from '@playwright/test'
import { apiTestData } from './helpers/api-test-data.js'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

test('Uploads default parameters and sees them saved', async ({ page }) => {
  await signInAs(page, userWithRole, '/DefaultParametersUploadFile')

  await expect(
    page.getByRole('heading', {
      name: 'Upload new default calculator parameters'
    })
  ).toBeVisible()
  await expectNoAxeViolations(page)

  await page
    .getByLabel('Choose file')
    .setInputFiles(apiTestData('defaultParams.csv'))
  await page.getByRole('button', { name: 'Upload file' }).click()

  await expect(
    page.getByRole('heading', {
      name: /Calculator parameters saved for \d{4} to \d{4}/
    })
  ).toBeVisible({ timeout: 30_000 })
  await expectNoAxeViolations(page)

  await page
    .getByRole('button', { name: 'View default calculator parameters' })
    .click()
  await expect(
    page.getByText('Last updated by Journey Test User')
  ).toBeVisible()
  await expectNoAxeViolations(page)
})
