import { test, expect } from '@playwright/test'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

test('Signs in a user with the role, who sees the home page', async ({
  page
}) => {
  await signInAs(page, userWithRole)

  await expect(
    page.getByRole('heading', {
      name: 'Manage waste disposal fee calculations'
    })
  ).toBeVisible()
  await expect(page.getByText('Signed in as Journey Test User')).toBeVisible()
  await expectNoAxeViolations(page)
})
