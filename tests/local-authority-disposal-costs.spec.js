import { test, expect } from '@playwright/test'
import { apiTestData } from './helpers/api-test-data.js'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

test('Uploads local authority disposal costs and sees them saved', async ({
  page
}) => {
  await signInAs(page, userWithRole, '/LocalAuthorityUploadFile')

  await expect(
    page.getByRole('heading', { name: 'Upload new local authority costs' })
  ).toBeVisible()
  await expectNoAxeViolations(page)

  await page.getByLabel('Choose file').setInputFiles(apiTestData('lapcap.csv'))
  await page.getByRole('button', { name: 'Upload file' }).click()

  await expect(
    page.getByRole('heading', {
      name: /Calculator local authority disposal costs saved for \d{4} to \d{4}/
    })
  ).toBeVisible({ timeout: 30_000 })
  await expectNoAxeViolations(page)

  await page.getByText('View Local authority disposal costs').click()
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Local authority disposal costs'
    })
  ).toBeVisible()
  await expect(
    page.getByText('Last updated by Journey Test User')
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'England' })).toBeVisible()
  await expectNoAxeViolations(page)
})
