# Chapter 2: GraphQL, where the client writes the order

It is 2012. Facebook's app on the phone is slow. Phones have weak batteries, and mobile data is expensive. To show a single screen, the app has to ask many addresses one after the other, and each of them sends back far more than fits on the screen.

The engineers could have built a special address for each screen. But there were new screens every week, and several apps, and old versions of those apps that nobody had updated. So they turned the whole idea around:

**What if the server doesn't decide what's in the answer, but the client does?**

In 2015 they gave the result away to everybody, and that is GraphQL. By the end of this chapter you'll know how it works, why it is so pleasant for clients, and why it gives the people who run the servers a few sleepless nights.

Our [weather-api](../weather-api/README.md) speaks GraphQL too, next to REST. Start it if you want to try things while you read:

```bash
cd weather-api
npm install
npm run dev
```

Then open http://localhost:3000/graphiql. On the left you write a query, click on the pink button, and see the answer on the right. You can copy every query in this chapter into it. (The page loads its scripts from the internet.)

**In this chapter**

1. [The problem with the fixed menu](#1-the-problem-with-the-fixed-menu)
2. [Ask for a shape, get the shape](#2-ask-for-a-shape-get-the-shape)
3. [Why it is called "graph"](#3-why-it-is-called-graph)
4. [The schema](#4-the-schema)
5. [Resolvers do the work](#5-resolvers-do-the-work)
6. [Reading](#6-reading)
7. [Writing](#7-writing)
8. [When something goes wrong](#8-when-something-goes-wrong)
9. [The 1 + n trap](#9-the-1--n-trap)
10. [Keeping strangers in check](#10-keeping-strangers-in-check)
11. [Documentation for free](#11-documentation-for-free)
12. [When to use GraphQL](#12-when-to-use-graphql)

---

## 1. The problem with the fixed menu

Say you are building a small weather app. The start screen shows one thing: *the name of each city, and today's temperature*.

With REST, you start like this:

```text
GET /api/cities
```

And you get this for each city:

```json
{
  "uuid": "7941b0df-ccf5-48bd-a525-5392170f5117",
  "name": "Istanbul",
  "country": "Turkey",
  "region": "Asia",
  "timezone": "Europe/Istanbul",
  "latitude": 41.0082,
  "longitude": 28.9784,
  "deleted": false
}
```

You wanted *one* of these eight fields. That's called **over-fetching**: you get more than you need.

And the temperature isn't even in there. A typical REST API would have another address for it, so you ask again for each city:

```text
GET /api/forecasts?city=7941b0df...
GET /api/forecasts?city=89ee4c08...
GET /api/forecasts?city=...            and so on
```

That's **under-fetching**: one answer isn't enough, so you have to ask again. On a phone with bad reception, each round trip hurts.

You could repair both. In chapter 1 we had `?fields=name` against the first problem. Against the second one, you could build a special address, `/api/cities-with-temperature-for-the-start-screen`. But next week the designer wants the chance of rain on the screen as well. And the watch app wants only three cities. Soon you have one address per screen, and for every change in the app, somebody has to change the server.

### A restaurant with two menus

Think of two restaurants:

- **REST is the one with the set menu.** Number 4 is schnitzel with fries and salad. You don't like salad? You get it anyway. You'd like an egg on top? Sorry, then we'd have to print a new menu.
- **GraphQL is the one with the order pad.** The menu lists all ingredients. You write down exactly what you want on your plate, and that's what comes out of the kitchen. All on one plate, in one go.

The second one sounds much better, doesn't it? Keep in mind that somebody has to cook it. We'll get back to the kitchen.

## 2. Ask for a shape, get the shape

This is the start screen of our app, as a GraphQL query:

```graphql
{
  cities {
    name
    forecasts(days: 1) {
      temperature
    }
  }
}
```

And this is the answer, shortened to two cities:

```json
{
  "data": {
    "cities": [
      {
        "name": "Cairo",
        "forecasts": [{ "temperature": 16 }]
      },
      {
        "name": "Istanbul",
        "forecasts": [{ "temperature": 11 }]
      }
    ]
  }
}
```

Look at the two of them again. **The answer has the same shape as the question.** A query is like an empty form, and the server fills it in. That's the heart of GraphQL. Everything else in this chapter follows from it.

No field too many, no second request. In numbers, for our six cities:

| | Size of the answer |
|---|---|
| REST, all cities | 1,188 bytes |
| GraphQL, only the names | 137 bytes |
| GraphQL, names *and* temperatures | 335 bytes |

(To be fair: REST with `?fields=name` would also be small.)

You say *what* you want, not *how* to get it. This is called **declarative**, and you know it from another language: SQL. The difference is what they talk to. SQL talks to a database. GraphQL talks to an API, and behind that can be anything: a database, a file, three other services.

### It's only a POST

Is there some new kind of connection behind it? No. A GraphQL query is a piece of text that travels in an ordinary HTTP request:

```http
POST /graphql HTTP/1.1
Content-Type: application/json

{"query": "{ cities { name } }"}
```

You don't need a library for that, `fetch` is enough:

```ts
const response = await fetch('http://localhost:3000/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: '{ cities { name } }' }),
})
```

In REST, there are many addresses and several methods. In GraphQL, there is **one address and nearly always `POST`**. Everything that matters is in the text.

## 3. Why it is called "graph"

Draw your data on a piece of paper: a dot for each thing, and a line wherever two things belong together. Cities have forecasts, and each forecast belongs to a city. If our app had users, they would have favorite cities, and friends with favorite cities of their own.

```mermaid
flowchart LR
    U((User)) -- favorites --> C((City))
    U -- friends --> U
    C -- forecasts --> F((Forecast))
    F -- city --> C
```

Dots and lines: in mathematics, that's a **graph**. The dots are called *nodes*, and the lines *edges*.

A query is a walk through this picture. You start somewhere, take what you need, walk along a line to the next dot, and take something there:

```graphql
{
  cities {            # start at the cities
    name              # take the name
    forecasts {       # walk along the line to the forecasts
      temperature     # take the temperature
    }
  }
}
```

In REST you think in *things with addresses*. In GraphQL you think in *things and how they are connected*.

## 4. The schema

The customer in our restaurant can only order what's on the list of ingredients. In GraphQL, this list is called the **schema**. It's the contract between client and server, and it's pleasant to read. This is a part of [ours](../weather-api/src/graphql/schema.graphql):

```graphql
type City {
  uuid: ID!
  name: String!
  latitude: Float!
  forecasts(days: Int! = 3): [Forecast!]
}

type Forecast {
  date: String!
  temperature: Int!
  city: City!
}

type Query {
  cities(search: CitySearch, sort: String! = "name", page: Int! = 1, pageSize: Int! = 10): [City!]
  city(uuid: ID!): City
}
```

Read it like this: there is a type `City`. It has a `name`, and that is a text. It has `forecasts`, and that is a list of `Forecast`. The type `Query` is the entrance: here are the things with which a query may begin.

### The exclamation mark

It means: **this is never `null`**. You can rely on it. In lists, it can be in two places, and that looks odd at first:

| Type | May the list be missing? | May there be holes in it? |
|---|---|---|
| `[City]` | Yes | Yes |
| `[City!]` | Yes | No |
| `[City!]!` | No | No |

Why don't we write `!` everywhere? Section 8 has a surprise for you.

### The vocabulary

You don't have to learn this by heart. Come back when you need it.

| Word | Meaning |
|---|---|
| **Schema** | The list of everything that exists, with types |
| **Type** | The shape of a thing, such as `City` |
| **Field** | One piece of a thing, such as `name` |
| **Argument** | A special wish for a field: `forecasts(days: 1)` |
| **Scalar** | A simple value at the end of the walk: `Int`, `Float`, `String`, `Boolean`, `ID` |
| **Input** | The shape of data that you send *in*, such as `CityInput` |
| **Query** | Read something |
| **Mutation** | Change something |
| **Subscription** | "Keep me posted": the server sends news, often over a WebSocket. Our API doesn't have any |
| **Resolver** | The function that gets the value of a field |

### What comes first, the list or the kitchen?

- **Schema-first**: you write the schema, and then the code that fulfils it. Client and server people can agree on it before anybody has programmed anything.
- **Code-first**: you write code, and a library makes the schema out of it. Nothing can drift apart, because there is only one source.

The book uses code-first. We use schema-first, because you can see the contract at a glance.

### The server checks before it cooks

Since everything has a type, the server can check a query *before* it does any work. If you make a typo:

```graphql
{ cities { nam } }
```

you get an answer that is more helpful than many a colleague:

```json
{"errors":[{"message":"Cannot query field \"nam\" on type \"City\". Did you mean \"name\"?"}]}
```

A good editor knows the schema too. It completes the names while you are typing, and underlines mistakes in red.

## 5. Resolvers do the work

The schema only says *what* exists. Somebody has to get it. For this, there are **resolvers**, and they are nothing more than functions:

```ts
const query = {
  cities: (args) => cityService.listCities(...),
  city: ({ uuid }) => toCity(cityService.getCity(uuid)),
}
```

When a query arrives, GraphQL walks down through it, calls the function for each field, and puts the results together:

```mermaid
flowchart LR
    Q["cities"] --> A["Cairo"] --> A1["name: Cairo"]
    A --> A2["forecasts()"] --> A3["temperature: 16"]
    Q --> B["Istanbul"] --> B1["name: Istanbul"]
    B --> B2["forecasts()"] --> B3["temperature: 11"]
```

For `name` there's nothing to do, the value is already in the city. For `forecasts` we need a function. And here comes the clever part: **it's only called if somebody asks for forecasts.** If you only want names, nobody looks for the weather.

```ts
const toCity = (city) => ({
  ...city,                          // name, country, latitude and so on
  forecasts: async ({ days }, context) => {
    const forecasts = await context.forecasts.load(city.uuid)
    return forecasts.slice(0, days)
  },
})
```

This is slightly shortened. The full version is in [resolvers.ts](../weather-api/src/graphql/resolvers.ts).

### A reward for good order

Do you remember our [city.service.ts](../weather-api/src/services/city.service.ts) from chapter 1? It knows nothing about HTTP, and now that pays off. For GraphQL, we didn't have to change a single line in it:

```mermaid
flowchart LR
    R["REST<br/>controllers"] --> S["City service<br/>the rules"]
    G["GraphQL<br/>resolvers"] --> S
    S --> D[(Cities)]
```

A city's name must be unique, latitudes end at 90, and a deleted city can't be deleted again: these rules are in one place and apply to both. If your rules were in the controllers, you'd now have to write them a second time.

The client never finds out where a resolver gets its data. That's why many companies use GraphQL as a **front door**: behind it there are ten old services, and in front the client sees one tidy graph.

## 6. Reading

You already know the basics. These are the tools you'll need after that.

### Arguments

Every field can have special wishes, not only the first one:

```graphql
{
  cities(search: { region: "asia" }, sort: "-name") {
    name
    forecasts(days: 2) {
      date
      temperature
    }
  }
}
```

In REST, the wishes are at the end of the address and apply to everything. Here they are right next to the field they belong to.

### Page by page

```graphql
{ cities(page: 2, pageSize: 2) { name } }
```

It's the same as in REST, and with the same upper limit of 100. GraphQL has no opinion about pages, so you have to build them yourself. Never offer a list without a limit!

### Aliases

What if you want the same field twice, with different wishes? The answer can't have two keys called `cities`. So you give them names:

```graphql
{
  warm: cities(search: { region: "africa" }) { name }
  far:  cities(search: { name: "tokyo" }) { name }
}
```

```json
{"data":{"warm":[{"name":"Cairo"}],"far":[{"name":"Tokyo"}]}}
```

### Variables

In a real app, the region comes from an input field. You might be tempted to glue it into the text:

```ts
const query = `{ cities(search: { region: "${input}" }) { name } }`   // please don't!
```

If somebody types in a quotation mark, your query is broken. And if somebody types in something clever, it does something other than you wanted. It's the same mistake as with SQL injection.

The right way is to leave the query as it is and send the values separately:

```graphql
query Trip($region: String!, $days: Int!) {
  cities(search: { region: $region }) {
    name
    forecasts(days: $days) { temperature rainProbability }
  }
}
```

```json
{ "region": "asia", "days": 2 }
```

`Trip` is a name that you can choose freely. It helps you to find the query in the logs later. In GraphiQL, the values go into the field *Variables* at the bottom.

### Fragments

If you need the same fields in several places, you can give them a name:

```graphql
{
  first: cities(page: 1, pageSize: 1) { ...card }
  second: cities(page: 2, pageSize: 1) { ...card }
}

fragment card on City {
  name
  country
}
```

## 7. Writing

A query only reads. If you want to change something, you write **`mutation`** in front:

```graphql
mutation {
  obtainJwt(username: "admin", password: "admin") {
    access
  }
}
```

Compare this with REST. There it was always the same few verbs, and the address said which thing. Here you give each action its own name: `createCity`, `renameCity`, `sendStormWarning`. It's closer to how you talk about your program. No more puzzling over which of the five verbs fits "send a storm warning".

| | REST | GraphQL |
|---|---|---|
| Create | `POST /api/cities` | `createCity(data: {...})` |
| Change | `PATCH /api/cities/{uuid}` | `updateCity(uuid: "...", data: {...})` |
| Delete | `DELETE /api/cities/{uuid}` | `deleteCity(uuid: "...")` |

### Create a city

With the token from above, you may change things. In GraphiQL, it goes into the field *Headers*:

```json
{ "Authorization": "Bearer eyJhbGciOi..." }
```

It's the same wristband as in chapter 1. GraphQL doesn't have a login of its own, and it doesn't need one.

```graphql
mutation {
  createCity(data: {
    name: "Osloo", country: "Norway", region: "Europe",
    timezone: "Europe/Oslo", latitude: 59.9139, longitude: 10.7522
  }) {
    uuid
    forecasts(days: 1) { temperature }
  }
}
```

Did you see the last lines? A mutation also has an answer, and you choose its shape. You create a city and get its first forecast in the same breath. In REST, that would be another request.

### Several things at once

Oh dear, we wrote "Osloo". Let's correct that, and then clean up:

```graphql
mutation ($id: ID!) {
  updateCity(uuid: $id, data: { name: "Oslo" }) { name }
  deleteCity(uuid: $id) { deleted }
}
```

Two changes, one request. The order is guaranteed here: **mutations run one after the other**, from top to bottom. Fields of a query, on the other hand, may run at the same time, since they only look and can't get in each other's way.

But be careful: this isn't a transaction. If the second one fails, the first one has still happened.

## 8. When something goes wrong

Now for the part that surprises nearly everybody who comes from REST. Let's ask for two things at once, and one of them is nonsense (our forecast ends after 7 days):

```graphql
{
  istanbul: city(uuid: "7941b0df-ccf5-48bd-a525-5392170f5117") {
    name
    forecasts(days: 99) { temperature }
  }
  africa: cities(search: { region: "africa" }) { name }
}
```

Which status code would you send? `200`, because Cairo is there? `400`, because 99 is wrong? Both would be half a lie. GraphQL's answer is:

```json
{
  "errors": [{
    "message": "days: Too big: expected number to be <=7",
    "path": ["istanbul", "forecasts"],
    "extensions": { "code": "BAD_REQUEST" }
  }],
  "data": {
    "istanbul": { "name": "Istanbul", "forecasts": null },
    "africa": [{ "name": "Cairo" }]
  }
}
```

**You get what worked, and a list of what didn't.** `path` says exactly where the hole is. The app can show everything else and write "no forecast available" in this one spot.

And the status code is **`200`**. The package has arrived, even if something in it is broken. So remember this rule:

> **With GraphQL, never look only at the status code. Look for `errors`.**

In [handler.ts](../weather-api/src/graphql/handler.ts) you can see the three steps of a request. Only the first two can end with `400`, because then nothing has been done yet:

| Step | What can go wrong | Status |
|---|---|---|
| 1. Parse | That isn't GraphQL at all | `400` |
| 2. Check against the schema | This field doesn't exist | `400` |
| 3. Run | City not found, not logged in, ... | `200` with `errors` |

(Servers differ here. Some answer with `200` even in the first two cases.)

Since there's no status code per field, we put a code into the error: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`. They are the good old `401`, `403` and `404` in new clothes.

### The surprise with the exclamation mark

Now you can understand why we wrote `forecasts: [Forecast!]` and not `[Forecast!]!`.

`!` promises: never `null`. But what if the forecast fails? Then GraphQL has to break its promise, and it doesn't do that. Instead, it deletes the *whole city*. If the city also had a `!`, it would delete the level above, and so on. In the end, a single failed forecast empties the whole answer.

We fell into this trap ourselves while building it. With `!` everywhere, a request with four mutations answered only `"data": null`, although three of them had been carried out. A client would have believed that nothing had happened.

So the rule is: **put a `!` on everything that comes for certain, and none on everything that can fail on its own.**

## 9. The 1 + n trap

Let's go back to the kitchen. Here's our harmless query from the beginning again:

```graphql
{ cities { name forecasts(days: 1) { temperature } } }
```

Each city calls its function `forecasts()`. Each function does its job properly and looks into the database. With six cities, our log shows this:

```text
[database] forecasts of 1 city
[database] forecasts of 1 city
[database] forecasts of 1 city
[database] forecasts of 1 city
[database] forecasts of 1 city
[database] forecasts of 1 city
```

One query for the list, and then one more for each city: **1 + n**. With six cities, nobody notices. With a thousand, your database is on its knees. The nasty thing is that no line of code looks wrong.

Imagine a waiter who walks to the kitchen for one beer, comes back, walks to the kitchen for the next beer... A good waiter goes around the table first, writes everything down, and then walks *once*.

This waiter is called **DataLoader**:

```ts
forecasts: new DataLoader(getForecasts)     // getForecasts gets a list of cities
```

The resolvers don't call the database anymore, but `context.forecasts.load(city.uuid)`. That only means: "Write it down." When all of them have ordered, the loader goes to the kitchen once:

```text
[database] forecasts of 6 cities
```

The same answer, with one trip instead of six. The loader lives in [context.ts](../weather-api/src/graphql/context.ts). Each request gets a new one, because it also remembers what it has fetched, and Ana's answers are none of Ben's business.

You can have this problem in REST too. But there you notice it sooner, because *you* decide what is in an answer. Here any client can walk into it.

## 10. Keeping strangers in check

In REST, you decide which questions there are. In GraphQL, a stranger writes the question. That is the whole charm of it, and the whole danger.

Remember rate limiting from chapter 1: so many requests per minute. It's nearly useless here, because **a single request can contain the work of ten thousand.** There are two ways to do that:

**Going deep.** A city has forecasts, each forecast has a city, which has forecasts:

```graphql
{ cities { forecasts { city { forecasts { city { forecasts { city { name } } } } } } } }
```

With 10 cities and 3 days, that's already 270 names, and each further round makes it three times more.

**Going wide.** The same thing again and again, under different names:

```graphql
{ a1: cities { name }  a2: cities { name }  a3: cities { name }  ...and so on until a1000 }
```

That's great for guessing passwords, by the way. A thousand attempts with `obtainJwt`, and to your rate limit it's one request.

Our API has a limit for both, in [limits.ts](../weather-api/src/graphql/limits.ts): five levels at most, and no more than 1,000 words and brackets. Both are checked before a single resolver runs:

```json
{"errors":[{"message":"The query has 8 levels, but only 5 are allowed."}]}
```

That still leaves room for about seventy attempts at a password in one request. For a real API, you would also count failed logins.

### What else helps

| Measure | Idea |
|---|---|
| **Cost** | Every field has a price, `cities` more than `name`. Each client has a budget |
| **Time limit** | What takes longer than a few seconds is stopped |
| **Allowlist** | You accept only queries that you know |

The last one is the strongest. If only your own app uses the API, you know all of its queries. Put them on a list, and refuse everything else. The freedom remains for your developers, and strangers don't get any.

### Who may do what?

In REST, we had a guard in front of the address: only admins may `POST` to `/api/cities`. Here everything goes through one door, so a guard there would either stop everybody or nobody. The question has to be asked further inside, in each resolver:

```ts
createCity({ data }, context) {
  context.requireAdmin()
  return toCity(cityService.createCity(validate(citySchema, data)))
}
```

That's easy to forget. And data can be reached on *several paths*. If someday a user's email address is reachable over `city → fans → email`, it's no help that you have protected `users`. So the safest place for such rules is deep down, in the services.

## 11. Documentation for free

You can ask a GraphQL API about itself:

```graphql
{ __type(name: "Forecast") { fields { name description } } }
```

```json
{"data":{"__type":{"fields":[
  {"name":"date","description":null},
  {"name":"temperature","description":"In degrees Celsius"},
  {"name":"rainProbability","description":"In percent"},
  {"name":"city","description":null}
]}}}
```

This is called **introspection**, and everything that belongs to it begins with two underscores. The descriptions come from the schema, where they are written in quotation marks above the field.

Tools are built on this. **GraphiQL** gets the whole schema, completes your words while you type, and has documentation that you can click through (the book icon at the top left). Nobody had to write it. In chapter 1, we wrote an OpenAPI file by hand and had to keep it up to date.

There's a catch, of course: an attacker gets the map of your house as well. So our API switches off both introspection and GraphiQL in production. That's no real protection, only a closed curtain. What nobody may see needs a permission check.

### New version? No, thanks

In REST, we had `?version=v1`. GraphQL APIs usually do without versions. Why does that work?

Because each client says which fields it needs. If you add a new one, nobody notices. Old clients don't ask for it, so they don't get it. And if you want to get rid of a field, you mark it:

```graphql
temperature: Int! @deprecated(reason: "Use temperatureCelsius")
```

The tools show it crossed out. You can see in your logs who still uses it, and when nobody does anymore, you delete it.

## 12. When to use GraphQL

### What speaks for it

- **Exactly what you need**, in one request. That's good for phones and bad connections.
- **The app can change without the server.** A new screen needs other fields? Write another query.
- **Types and documentation** are always there and always correct.
- **One front door** for many services.

### What speaks against it

- **Caching is hard.** In REST, the address says what it is about, and every cache in the world can work with that. Here it's always the same address with a `POST`. You have to take care of caching yourself, usually in the client.
- **The server has more to do.** 1 + n, depth, width, cost: all of this is your job now.
- **Errors with status `200`** confuse tools that only look at the code.
- **Files** aren't covered. For uploading photos, most people build a normal REST address next to it.
- **It's a lot of machinery.** For three addresses and one client, it isn't worth it.

### REST and GraphQL side by side

| | REST | GraphQL |
|---|---|---|
| You think in | Things with addresses | Things and their connections |
| Addresses | Many | One |
| Who decides what's in the answer? | The server | The client |
| Something went wrong | Status code | `errors` in the answer |
| Caching | Built into HTTP | Do it yourself |
| New version | `v2` | Add fields, mark old ones |
| Easy for | The server | The client |

The last line is the most honest one. **GraphQL doesn't make the work disappear. It moves it from the client to the server.** That's a good deal if you have many different clients. It's a bad one if you have a single client, and you are writing both sides yourself.

### So what do I choose?

| Your situation | Take |
|---|---|
| Many different screens or apps, data with many connections | **GraphQL** |
| One tidy entrance for many services | **GraphQL** |
| A public API for everybody | [REST](./01-rest.md), it's the one that everybody knows |
| The same data for all, and lots of it | [REST](./01-rest.md), because of the caches |
| Small and simple | [REST](./01-rest.md) |

And you can have both. Our weather API shows it: two doors, and the same kitchen behind them.

---

## Remember this

- The client describes the shape, and the answer has that shape.
- The **schema** says what exists, and the **resolvers** get it. A resolver runs only if somebody asks for its field.
- **Query** reads, **mutation** changes. Mutations run one after the other.
- Put values into **variables**, never into the text of the query.
- Errors often come with status `200`. Look for `errors`.
- A `!` on something that can fail takes everything around it down with it.
- **1 + n**: without a DataLoader, every city goes to the database on its own.
- Don't only count requests. Limit how deep and how wide a query may be.

## Check yourself

1. Your app needs only names, but gets twenty fields. What is this called, and how does GraphQL solve it?
2. Why does nobody look into the weather database for `{ cities { name } }`?
3. The answer has the status `200`. Has everything worked?
4. Your query shows 50 cities with their forecasts. How many trips to the database are there without a DataLoader, and how many with one?
5. Somebody sends you one request per minute, and your database is at 100 %. How can that be?
6. Why is it hard for a CDN to cache GraphQL?
7. Why doesn't a new field break old clients?
8. You want a small public API that gives everybody the same list of holidays. GraphQL or REST?

<details>
<summary>Answers</summary>

1. Over-fetching. The client lists the fields that it needs and gets only those.
2. The resolver of `forecasts` is called only if the field is in the query.
3. You don't know yet. Look for `errors` in the answer.
4. Without: 1 for the cities and 50 for the forecasts, so 51. With: 2.
5. The request is very deep or very wide and causes thousands of database queries. Counting requests doesn't help, you have to limit the size of a query.
6. All requests are a `POST` to the same address. The cache can't tell from the outside what was asked for.
7. Clients only get what they ask for. The old ones don't know the new field, so they don't ask for it.
8. REST. Everybody gets the same, so caches can do nearly all the work, and people can simply open the address in the browser.

</details>

## Try it yourself

Start the API and open http://localhost:3000/graphiql.

1. Get the names and countries of all cities in Asia.
2. Add the forecast for two days, with the date and the chance of rain.
3. Write `nam` instead of `name`. What does the editor do before you even send it?
4. Get a token with `obtainJwt`, put it into *Headers*, and create the city where you live.
5. In a single request, rename it and delete it twice. What is in `data` and what is in `errors`? (Give the two deletes different aliases.)
6. Watch the terminal while you ask for all cities with forecasts. How many trips to the database do you see? Then go to [resolvers.ts](../weather-api/src/graphql/resolvers.ts) and replace `await context.forecasts.load(city.uuid)` with `(await getForecasts([city.uuid]))[0]` (you have to import `getForecasts`). What has changed?
7. Try to build a query with six levels.

**More:** [the exercises of chapter 2](../exercises/02-graphql/), with a complete GraphQL server in a single small file

Back to [chapter 1, REST](./01-rest.md) or to the [list of chapters](./README.md)
