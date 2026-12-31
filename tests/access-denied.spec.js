import { test, expect } from '@playwright/test'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithoutRole } from './helpers/sign-in.js'

test('Shows a user without the role the access denied page, wherever they go', async ({
  page
}) => {
  await signInAs(page, userWithoutRole)

  await expect(page).toHaveURL(/\/Account\/AccessDenied\?ReturnUrl=%2F$/)
  await expect(
    page.getByRole('heading', {
      name: 'You do not have permission to access this service'
    })
  ).toBeVisible()
  await expect(page.getByText('No Role User')).toBeVisible()
  await expectNoAxeViolations(page)

  await page.goto('/ChangeFinancialYear')
  await expect(page).toHaveURL(
    /\/Account\/AccessDenied\?ReturnUrl=%2FChangeFinancialYear$/
  )
  await expect(page.getByRole('link', { name: 'Sign out' })).toBeVisible()
})
