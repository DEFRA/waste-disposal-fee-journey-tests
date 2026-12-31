import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const dir = await mkdtemp(path.join(tmpdir(), 'common-data-api-stub-'))
process.env.TEST_DATA_DIR = dir
const { ndjson, parseCsv } = await import('./server.js')

await writeFile(
  path.join(dir, '2026-organisation-data.csv'),
  'organisation_id,subsidiary_id,organisation_name,trading_name,submitter_id,status_code,joiner_date,leaver_date\n' +
    '110000,NULL,Good Ltd,,11111111-1111-1111-1111-111111111111,NULL,NULL,NULL\n'
)
await writeFile(
  path.join(dir, '2026-pom-data.csv'),
  'organisation_id,subsidiary_id,submission_period,packaging_activity,packaging_type,packaging_class,packaging_material,packaging_material_weight,submission_period_desc,submitter_id,packaging_material_subtype,ram_rag_rating\n' +
    '110000,110001,2025-H1,SO,HH,O1,AL,100000,January to June 2025,11111111-1111-1111-1111-111111111111,NULL,R\n'
)

test("serves the year's organisations as the integration tests map them", async () => {
  const body = await ndjson('/api/paycal/v2/organisations', '2026')

  assert.deepEqual(body.split('\n'), [
    JSON.stringify({
      OrganisationId: 110000,
      SubsidiaryId: null,
      OrganisationName: 'Good Ltd',
      TradingName: '',
      SubmitterId: '11111111-1111-1111-1111-111111111111',
      RegulatorStatus: 'Accepted',
      StatusCode: null,
      JoinerDate: null,
      LeaverDate: null,
      SubmissionPeriodYear: 2026,
      OrganisationSize: 'L',
      FileName: null,
      CreatedAt: null
    }),
    ''
  ])
})

test("serves the year's packaging data as the integration tests map it", async () => {
  const [record] = (await ndjson('/api/paycal/v2/poms', '2026'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))

  assert.equal(record.PackagingMaterialWeight, 100000)
  assert.equal(record.PackagingMaterialSubtype, null)
  assert.equal(record.RamRagRating, 'R')
  assert.equal(record.RegulatorStatus, 'Accepted')
  assert.equal(record.OrganisationSize, 'L')
})

test('has nothing for a year without test data, another path, or a year that is not one', async () => {
  assert.equal(await ndjson('/api/paycal/v2/poms', '2030'), null)
  assert.equal(await ndjson('/api/paycal/v2/other', '2026'), null)
  assert.equal(await ndjson('/api/paycal/v2/poms', '../2026'), null)
  assert.equal(await ndjson('/api/paycal/v2/poms', null), null)
})

test('refuses quoted cells rather than read them wrongly', () => {
  assert.throws(() => parseCsv('a,b\n"x,y",z\n'), /Quoted CSV cells/)
})
