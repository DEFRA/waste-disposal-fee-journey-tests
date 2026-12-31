// Stands in for the Common Data API, which the Calculator API loads a year's organisations and
// packaging (POM) data from when a run starts. It serves the API's integration test data, from
// the API checkout the stack is built from, mapped as the API's integration tests map it
// (BaseIntegrationTest's Organisations and StreamPoms): every organisation is large, and every
// submission accepted.

import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'

const testData = process.env.TEST_DATA_DIR ?? '/test-data'

/**
 * @returns the CSV's rows, as objects keyed by its header, with NULL read as null. The test data
 * has no quoted cells, so a cell with a quote is refused rather than read wrongly.
 */
export function parseCsv(text) {
  const [header, ...rows] = text.split(/\r?\n/).filter((line) => line !== '')
  if (text.includes('"')) {
    throw new Error('Quoted CSV cells are not supported')
  }

  const columns = header.split(',')
  return rows.map((row) => {
    const cells = row.split(',')
    return Object.fromEntries(
      columns.map((column, i) => [
        column,
        cells[i] === undefined || cells[i].toUpperCase() === 'NULL'
          ? null
          : cells[i]
      ])
    )
  })
}

export function organisation(row, relativeYear) {
  return {
    OrganisationId: Number(row.organisation_id),
    SubsidiaryId: row.subsidiary_id,
    OrganisationName: row.organisation_name,
    TradingName: row.trading_name,
    SubmitterId: row.submitter_id,
    RegulatorStatus: 'Accepted',
    StatusCode: row.status_code,
    JoinerDate: row.joiner_date,
    LeaverDate: row.leaver_date,
    SubmissionPeriodYear: relativeYear,
    OrganisationSize: 'L',
    FileName: row.file_name ?? null,
    CreatedAt: row.created_date_time ?? null
  }
}

export function pom(row) {
  return {
    OrganisationId: Number(row.organisation_id),
    SubsidiaryId: row.subsidiary_id,
    SubmissionPeriod: row.submission_period,
    PackagingActivity: row.packaging_activity,
    PackagingType: row.packaging_type,
    PackagingClass: row.packaging_class,
    PackagingMaterial: row.packaging_material,
    PackagingMaterialWeight:
      row.packaging_material_weight === null
        ? null
        : Number(row.packaging_material_weight),
    SubmissionPeriodDescription: row.submission_period_desc,
    SubmitterId: row.submitter_id,
    PackagingMaterialSubtype: row.packaging_material_subtype,
    RamRagRating: row.ram_rag_rating,
    OrganisationSize: 'L',
    RegulatorStatus: 'Accepted',
    FileName: row.file_name ?? null,
    CreatedAt: row.created_date_time ?? null
  }
}

const datasets = {
  '/api/paycal/v2/organisations': {
    file: 'organisation-data.csv',
    toRecord: organisation
  },
  '/api/paycal/v2/poms': { file: 'pom-data.csv', toRecord: pom }
}

/**
 * @returns the year's records as NDJSON, or null when there's no test data for the path or year
 */
export async function ndjson(pathname, relativeYear) {
  const dataset = datasets[pathname]
  if (!dataset || !/^\d{4}$/.test(relativeYear ?? '')) {
    return null
  }

  let text
  try {
    text = await readFile(
      path.join(testData, `${relativeYear}-${dataset.file}`),
      'utf8'
    )
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null
    }
    throw error
  }

  return parseCsv(text)
    .map((row) => JSON.stringify(dataset.toRecord(row, Number(relativeYear))))
    .map((line) => `${line}\n`)
    .join('')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer(async (request, response) => {
    const url = new URL(request.url, 'http://stub')
    if (url.pathname === '/health') {
      response.end('ok')
      return
    }

    try {
      const body = await ndjson(
        url.pathname,
        url.searchParams.get('RelativeYear')
      )
      if (body === null) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'application/x-ndjson' })
      response.end(body)
    } catch (error) {
      process.stderr.write(`${error.stack}\n`)
      response.writeHead(500).end()
    }
  }).listen(8080, () =>
    process.stdout.write('Common Data API stub on port 8080\n')
  )
}
