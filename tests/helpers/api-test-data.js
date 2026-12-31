import path from 'node:path'

/**
 * A file from the Calculator API's integration test data, in the API checkout the stack is built
 * from, so the data always matches the API being tested.
 */
export function apiTestData(file) {
  return path.resolve(
    process.env.API_DIR ?? '../epr-calculator-api',
    'src/EPR.Calculator.API.IntegrationTests/TestData',
    file
  )
}
