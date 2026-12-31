import { expect } from '@playwright/test'

export const userWithRole = {
  oid: '00000000-0000-0000-0000-000000000001',
  name: 'Journey Test User',
  preferred_username: 'journey.test@example.com',
  roles: ['SASuperUser']
}

export const userWithoutRole = {
  oid: '00000000-0000-0000-0000-000000000002',
  name: 'No Role User',
  preferred_username: 'no.role@example.com',
  roles: []
}

/**
 * Opens the page, signing in on the Entra ID stub's login page as a user with these claims.
 */
export async function signInAs(page, user, path = '/') {
  await page.goto(path)
  await expect(page).toHaveURL(/entra-stub\.localhost/)
  await page.locator('input[name="username"]').fill(user.preferred_username)
  await page
    .locator('textarea[name="claims"]')
    .fill(JSON.stringify({ ...user, sub: user.oid }))
  await page.getByRole('button', { name: /sign-?in/i }).click()
}
