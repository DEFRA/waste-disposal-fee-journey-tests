import { test, expect } from '@playwright/test'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

test('Changes the financial year, and the home page shows it', async ({
  page
}) => {
  await signInAs(page, userWithRole)
  await page.getByRole('link', { name: 'Change financial year' }).click()

  const heading = 'Which financial year do you want to manage?'
  await expect(page.getByRole('heading', { name: heading })).toBeVisible()
  await expectNoAxeViolations(page)

  await page.getByRole('button', { name: 'Set financial year' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'Select the financial year you want to manage'
  )
  await expectNoAxeViolations(page)

  await page
    .getByRole('alert')
    .getByRole('link', { name: 'Select the financial year you want to manage' })
    .click()
  await expect(
    page.getByRole('group', { name: heading }).getByRole('radio').first()
  ).toBeFocused()

  const years = page.getByRole('group', { name: heading }).getByRole('radio')
  const year = await page
    .getByRole('group', { name: heading })
    .locator('label')
    .last()
    .innerText()
  await years.last().check()
  await page.getByRole('button', { name: 'Set financial year' }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Manage waste disposal fee calculations'
    })
  ).toBeVisible()
  await expect(page.getByText(`Financial year ${year}`)).toBeVisible()
})
