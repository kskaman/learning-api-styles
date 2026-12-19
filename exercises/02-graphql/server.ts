// A small GraphQL API: pagination, and creating, changing and deleting cities. Open http://localhost:3006
import { randomUUID } from 'node:crypto'
import express from 'express'
import { buildSchema, graphql, GraphQLError } from 'graphql'

// 1. The schema: what can clients ask for?
const schema = buildSchema(`
  type City {
    id: ID!
    name: String!
    country: String!
  }

  type CityPage {
    total: Int!
    hasMore: Boolean!
    items: [City!]!
  }

  input CityInput {
    name: String!
    country: String!
  }

  type Query {
    city(id: ID!): City
    cities(limit: Int = 3, offset: Int = 0): CityPage!
  }

  type Mutation {
    createCity(input: CityInput!): City!
    updateCity(id: ID!, input: CityInput!): City!
    deleteCity(id: ID!): Boolean!
  }
`)

// 2. The data. A real API would use a database.
type CityInput = { name: string; country: string }
type City = CityInput & { id: string }

const cities: City[] = [
  { id: '1', name: 'Cairo', country: 'Egypt' },
  { id: '2', name: 'Copenhagen', country: 'Denmark' },
  { id: '3', name: 'Delhi', country: 'India' },
  { id: '4', name: 'Lima', country: 'Peru' },
  { id: '5', name: 'Toronto', country: 'Canada' },
]

function findCity(id: string) {
  const city = cities.find((c) => c.id === id)
  if (!city) throw new GraphQLError(`There is no city with the id ${id}`, { extensions: { code: 'NOT_FOUND' } })
  return city
}

// 3. The resolvers: one function for each field of Query and Mutation.
const resolvers = {
  city: ({ id }: { id: string }) => cities.find((c) => c.id === id) ?? null,

  cities: ({ limit, offset }: { limit: number; offset: number }) => {
    if (limit < 1 || limit > 50 || offset < 0) {
      throw new GraphQLError('limit must be 1 to 50, and offset 0 or more', { extensions: { code: 'BAD_INPUT' } })
    }
    return {
      total: cities.length,
      hasMore: offset + limit < cities.length,
      items: cities.slice(offset, offset + limit),
    }
  },

  createCity: ({ input }: { input: CityInput }) => {
    const city = { id: randomUUID(), ...input }
    cities.push(city)
    return city
  },

  updateCity: ({ id, input }: { id: string; input: CityInput }) => Object.assign(findCity(id), input),

  deleteCity: ({ id }: { id: string }) => {
    cities.splice(cities.indexOf(findCity(id)), 1)
    return true
  },
}

// 4. One address for everything.
const app = express()
app.use(express.json())

app.post('/graphql', async (req, res) => {
  const { query, variables } = req.body ?? {}
  if (typeof query !== 'string') return res.status(400).json({ errors: [{ message: 'Please send a query' }] })
  res.json(await graphql({ schema, source: query, variableValues: variables, rootValue: resolvers }))
})

// GraphiQL is a page in which you can write queries. It completes the names for you.
app.get('/', (_req, res) => {
  res.sendFile('graphiql.html', { root: import.meta.dirname })
})

app.listen(3006, () => console.log('Open http://localhost:3006'))
