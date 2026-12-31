# waste-disposal-fee-journey-tests

Journey tests for Calculate waste disposal fees: Playwright, with axe on each page, against
[waste-disposal-fee-frontend](https://github.com/DEFRA/waste-disposal-fee-frontend) and
[epr-calculator-api](https://github.com/DEFRA/epr-calculator-api) built from source and run in Docker Compose.

The frontend's unit and route tests cover each page on its own. These tests cover a user going through the pages,
against the real API and database.

- [What runs](#what-runs)
- [Running the tests locally](#running-the-tests-locally)
- [Writing a journey](#writing-a-journey)
- [Running on GitHub](#running-on-github)
- [Running from the CDP portal](#running-from-the-cdp-portal)
- [Licence](#licence)

## What runs

`compose.yml` starts:

| Service              | What it is                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| SQL Server           | The API's database, set up by the API's migrations, which add the financial years                                                                |
| Azurite              | Blob storage, for the results and billing files                                                                                                  |
| Redis                | The frontend's sessions                                                                                                                          |
| Calculator API       | Built from source, signing users in with its local sign-in option (`Oidc__Enabled`)                                                              |
| Frontend             | Built from source: the same build CDP runs, signing in with a client secret                                                                      |
| HTTPS proxy          | Serves the frontend at https://localhost:7165                                                                                                    |
| Entra ID stub        | Signs users in at https://entra-stub.localhost:8443. Its login page lets a test choose the user                                                  |
| Common Data API stub | Serves the organisation and packaging data a run loads: the API's integration test data, for 2025 and 2026. See `common-data-api-stub/server.js` |

No secrets are needed: the stub stands in for Entra ID, and the passwords and certificates are throwaways. Only the
frontend and the stub have ports on your machine, chosen so they don't clash with the services you run for local
development.

## Running the tests locally

You need Docker, and Node.js at the version in `.nvmrc`. The frontend and the API are built from checkouts next to this
one, on whatever branch they're on: `../waste-disposal-fee-frontend` and `../epr-calculator-api`. Set `FRONTEND_DIR` or
`API_DIR` to build from somewhere else.

```bash
npm ci
npx playwright install chromium

npm run stack:up    # makes the certificates, builds and starts everything
npm test
npm run test:headed # watch the browser

npm run stack:down  # stops everything and deletes the database
```

After changing the frontend or the API, run `npm run stack:up` again to rebuild them. It starts every service again, as it
makes new certificates, so it also empties the database.

The tests don't need an empty database, so you can run them again without restarting the stack.

## Writing a journey

Each migration ticket adds the journeys for the pages it moves, in `tests/`. Use the helpers in `tests/helpers/`:

- `signInAs(page, user, path)` opens the page and signs in on the stub's login page. `userWithRole` has the
  `SASuperUser` role; `userWithoutRole` doesn't.
- `expectNoAxeViolations(page)` checks the page against WCAG 2.2 AA. Call it on each page the journey reaches.

Open the page a journey needs rather than relying on what an earlier journey left, so each journey passes on its own and
on a database that's been used before. Data for a journey comes from the API's integration test data, in
`EPR.Calculator.API.IntegrationTests/TestData` in the API checkout, uploaded through the pages. A calculation run loads
its organisations and packaging data from the Common Data API stub, which serves the same test data's
`{year}-organisation-data.csv` and `{year}-pom-data.csv`, so run calculations for those years. `npm run test:stubs` runs
the stub's own tests.

## Running on GitHub

`run-journey-tests` builds each service from the branch with the PR's name if it has one, and from main otherwise, then
runs the tests. On every run it keeps the Allure and Playwright reports, traces and service logs as an artifact.

It runs:

- on this repo's PRs
- on the frontend's and the API's PRs, which check this repo out from the branch with their PR's name if it has one, and
  from main otherwise, then run `./journey-tests/run-journey-tests`
- by hand, from Actions, with a branch name

So a change to two or three repos is tested together when their branches share a name, before any is merged.

## Running from the CDP portal

The portal runs the Docker image that `publish.yml` builds when a PR is merged to main, against a CDP environment, from
Test Suites. `entrypoint.sh` runs the tests, publishes the Allure report to S3 with `bin/publish-tests.sh`, and exits
with 1 if a test failed.

Not set up yet: a run against a CDP environment would sign in through real Entra ID rather than the stub.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
