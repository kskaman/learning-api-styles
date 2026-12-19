// A client for the GraphQL server. It needs no library, GraphQL is only a POST with some text in it.

async function ask(title: string, query: string, variables = {}) {
  const response = await fetch('http://localhost:3006/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const result: any = await response.json()
  console.log(`\n=== ${title} (status ${response.status})`)
  console.log(JSON.stringify(result, null, 2))
  return result.data
}

const page = `query ($offset: Int) { cities(limit: 2, offset: $offset) { total hasMore items { name } } }`
await ask('Page 1', page, { offset: 0 })
await ask('Page 2', page, { offset: 2 })

const { createCity } = await ask(
  'Create a city',
  `mutation ($input: CityInput!) { createCity(input: $input) { id name } }`,
  { input: { name: 'Osloo', country: 'Norway' } },
)
const id = createCity.id

await ask(
  'Correct the typo',
  `mutation ($id: ID!, $input: CityInput!) { updateCity(id: $id, input: $input) { name country } }`,
  { id, input: { name: 'Oslo', country: 'Norway' } },
)

const remove = `mutation ($id: ID!) { deleteCity(id: $id) }`
await ask('Delete it', remove, { id })
await ask('Delete it again', remove, { id })
