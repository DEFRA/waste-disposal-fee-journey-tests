import { expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * Checks the page against WCAG 2.2 AA, listing each rule that fails and how many elements fail it.
 */
export async function expectNoAxeViolations(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => `${id} (${nodes.length})`)).toEqual(
    []
  )
}
