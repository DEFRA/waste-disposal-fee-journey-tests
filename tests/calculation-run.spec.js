import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { apiTestData } from './helpers/api-test-data.js'
import { expectNoAxeViolations } from './helpers/axe.js'
import { signInAs, userWithRole } from './helpers/sign-in.js'

// The year the API's integration test data has organisations and packaging data for, which the
// Common Data API stub serves
const financialYear = '2026 to 2027'

async function chooseFinancialYear(page) {
  await page.goto('/ChangeFinancialYear')
  await page.getByRole('radio', { name: financialYear, exact: true }).check()
  await page.getByRole('button', { name: 'Set financial year' }).click()
  await expect(page.getByText(`Financial year ${financialYear}`)).toBeVisible()
}

async function upload(page, path, file, saved) {
  await page.goto(path)
  await page.getByLabel('Choose file').setInputFiles(apiTestData(file))
  await page.getByRole('button', { name: 'Upload file' }).click()
  await expect(page.getByRole('heading', { name: saved })).toBeVisible({
    timeout: 30_000
  })
}

/**
 * Opens the run's details from the dashboard, refreshing them until the calculation has
 * finished: the Calculator API runs it in the background.
 */
async function openFinishedRun(page, runName) {
  await page.goto('/')
  await page.getByRole('link', { name: runName, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(runName)
  await expect(async () => {
    await page.reload()
    await expect(
      page.getByRole('link', { name: 'Classify this calculation' })
    ).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 120_000, intervals: [2_000] })
}

test('Runs a calculation, classifies it as a test run, downloads its results and deletes it', async ({
  page
}) => {
  test.setTimeout(240_000)
  const runName = `Journey run ${Date.now()}`

  await signInAs(page, userWithRole, '/ChangeFinancialYear')
  await chooseFinancialYear(page)
  await upload(
    page,
    '/DefaultParametersUploadFile',
    'defaultParams.csv',
    /Calculator parameters saved for 2026 to 2027/
  )
  await upload(
    page,
    '/LocalAuthorityUploadFile',
    'lapcap.csv',
    /Calculator local authority disposal costs saved for 2026 to 2027/
  )

  await test.step('Runs the calculator', async () => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Run a calculation' }).click()
    await expectNoAxeViolations(page)
    await page.getByLabel('Calculation name').fill(runName)
    await page.getByRole('button', { name: 'Run the calculator' }).click()

    await expect(page.locator('.govuk-panel')).toContainText(runName)
    await expectNoAxeViolations(page)
  })

  await test.step('Opens the run once it has finished', async () => {
    await openFinishedRun(page, runName)
    await expect(page.getByText(financialYear)).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('Downloads the results file', async () => {
    const downloading = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download results file' }).click()
    const download = await downloading

    expect(download.suggestedFilename()).toMatch(/\.csv$/)
    const results = await readFile(await download.path(), 'utf8')
    expect(results).toContain(runName)
    // A producer from the organisation data the Common Data API stub serves
    expect(results).toContain('Good L1 Ltd')
  })

  await test.step('Classifies it as a test run', async () => {
    await page.getByRole('link', { name: 'Classify this calculation' }).click()
    await expect(
      page.getByRole('heading', { name: 'Classify this calculation' })
    ).toBeVisible()
    await expectNoAxeViolations(page)

    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.locator('.govuk-error-summary')).toBeVisible()
    await expectNoAxeViolations(page)

    await page.getByRole('radio', { name: 'Test' }).check()
    await page.getByRole('button', { name: 'Continue' }).click()

    await expect(
      page.getByRole('heading', {
        name: 'Are you sure you want to change to Test?'
      })
    ).toBeVisible()
    await expectNoAxeViolations(page)
    await page.getByRole('button', { name: 'Confirm change' }).click()

    await expect(
      page.getByRole('heading', {
        name: 'This calculation is now changed to Test'
      })
    ).toBeVisible()
    await expectNoAxeViolations(page)
    await page
      .getByRole('button', { name: 'Return to the calculation details' })
      .click()

    await expect(
      page.getByRole('heading', { level: 1, name: runName })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Change this classification' })
    ).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('Deletes it', async () => {
    await page.getByRole('button', { name: 'Delete calculation' }).click()
    await expect(
      page.getByRole('heading', {
        name: 'Are you sure you want to delete this calculation?'
      })
    ).toBeVisible()
    await expectNoAxeViolations(page)

    await page.getByRole('button', { name: 'Delete calculation' }).click()
    await expect(
      page.getByRole('heading', { name: 'Calculation deleted' })
    ).toBeVisible()
    await expectNoAxeViolations(page)

    await page.getByRole('button', { name: 'Return to the dashboard' }).click()
    await expect(
      page.getByRole('link', { name: runName, exact: true })
    ).toHaveCount(0)
  })
})
