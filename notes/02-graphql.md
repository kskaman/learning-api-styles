# GraphQL, or letting the client write the question

_A walk through chapter 6 of "Learning API Styles" by Lukasz Dynowski and Marcin Dulak (O'Reilly). You don't need the book, but read [the REST chapter](./01-rest.md) first, because we'll argue with it a lot. The comparisons and little stories are mine, except for the restaurant, which is the book's. Facts that aren't in the chapter carry the tag `[beyond chapter]`, and so does everything about our own [weather-api](../weather-api/README.md)._

1. [All I wanted was the temperature](#1-all-i-wanted-was-the-temperature)
2. [Rub out the values](#2-rub-out-the-values)
3. [Two restaurants](#3-two-restaurants)
4. [Where the graph comes in](#4-where-the-graph-comes-in)
5. [A list of everything you may ask](#5-a-list-of-everything-you-may-ask)
6. [Inside the kitchen](#6-inside-the-kitchen)
7. [Renaming Tokyo](#7-renaming-tokyo)
8. [Half an answer](#8-half-an-answer)
9. [The waiter who kept walking](#9-the-waiter-who-kept-walking)
10. [A stranger writes the questions](#10-a-stranger-writes-the-questions)
11. [An API that describes itself](#11-an-api-that-describes-itself)
12. [Where did the work go?](#12-where-did-the-work-go)
13. [Now you explain it](#13-now-you-explain-it)
14. [Tables to look things up](#14-tables-to-look-things-up)

---

## 1. All I wanted was the temperature

Let's build a weather app for a phone. The first screen should be as simple as possible: a list of cities, and next to each name the temperature today. Two small pieces of information per city. What could go wrong?

We have a REST API, so we ask it for the cities. Our weather-api sends 1,188 bytes for its six cities `[beyond chapter]`, and for each one it looks like this:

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

I wanted the name. I got the time zone, and the longitude to four decimal places. This is called **over-fetching**: the answer contains more than you need, and your phone's battery pays for the delivery.

But look again, because there's a second problem, and it's the opposite of the first. The temperature isn't in there at all! In the book's service, forecasts live at another address, `/api/forecasts`. So I have to ask again, for each city. And I can't even send those questions off at the same time as the first one, since I don't know which cities there are until the first answer has arrived. This is **under-fetching**: the answer contains too little, and you have to go back.

So the same answer was too big and too small. That's a sign that something is wrong with the arrangement and not with our weather service. The server decided what goes into an answer, and it decided long before anybody drew this screen.

You could fix it for this one screen. Build a special address that returns names and temperatures and nothing else. It'll work beautifully until Thursday, when the designer wants the chance of rain as well. And then someone makes an app for a watch, which has room for three cities. Before long you have an address for every screen, and nobody can change a screen without asking the people who run the server.

This is roughly where Facebook was in 2012. They were rewriting their apps for iPhones and Android. Phones were slow, and data was expensive. There were many different clients to support, and a REST API had to be changed whenever a screen wanted something new. What they came up with is called **GraphQL**. They gave it away as open source in 2015, and by now it has a foundation of its own.

## 2. Rub out the values

You could invent GraphQL yourself. Let me show you how.

Write down the answer you _wish_ you had received. Don't worry about whether the server can do it. Just write it down, the way you'd like it to arrive:

```json
{
  "cities": [
    { "name": "Cairo", "forecasts": [{ "temperature": 16 }] },
    { "name": "Istanbul", "forecasts": [{ "temperature": 11 }] }
  ]
}
```

Now take an eraser and rub out all the values, since those are what you don't know yet. One city is enough as a pattern for all of them. What's left over?

```graphql
{
  cities {
    name
    forecasts {
      temperature
    }
  }
}
```

That's a GraphQL query. It's the answer with holes in it, and the server fills the holes. We'll add one small detail, `forecasts(days: 1)`, to say that we only want today, and then our screen is finished. You can really send this to our weather-api, and it comes back in a single round trip. `[beyond chapter]`

So the idea in one breath is this: _the server publishes a description of everything it has, the client sends a form listing just the parts it wants, and the answer comes back in the shape of the form._

If you've used SQL, this should feel familiar. In SQL you don't tell the database how to walk through its files. You say what you'd like to have, and it finds a way. Languages like that are called **declarative**. The difference is in what's behind the counter. SQL talks to a database. GraphQL talks to an _API_, and the data behind that may come from a database, or from files, or from three other services that are older than you'd like.

### And how does it travel?

You might suspect some new kind of connection. But GraphQL just borrows the one we have. The query is a piece of text, so we put it into the body of an ordinary HTTP request:

```http
POST /graphql HTTP/1.1
Content-Type: application/json

{"query": "query GetAllCities { cities { name } }"}
```

```json
{
  "data": {
    "cities": [
      { "name": "Cairo" },
      { "name": "Istanbul" },
      { "name": "Mexico City" },
      { "name": "Sao Paulo" },
      { "name": "Sydney" },
      { "name": "Tokyo" }
    ]
  }
}
```

That's 137 bytes instead of 1,188. `[beyond chapter]`

Notice what has happened to the lovely system of the last chapter. There, each thing had its own address, and the method told you what was going to happen to it. Here there's typically **one address for everything**, and nearly every request is a `POST`. All the meaning has moved out of the address and into the text. Keep that in mind. It's the source of most of the advantages, and later on we'll get the bill for it.

## 3. Two restaurants

The book has a comparison for this that I like a lot.

In the first restaurant there's a printed menu with fixed meals. Number 4 is fish with rice. If you'd like the fish without the rice, you get the rice anyway and leave it on your plate. If you'd like something that isn't on the menu, they have to add it first, print new menus, and hand them out to everybody. That's REST.

In the second restaurant, the menu is a list of ingredients. You write down what you want on your plate, and the kitchen puts together exactly that. Nothing gets left over, and you don't have to order a second time. That's GraphQL.

Everybody prefers the second restaurant when they hear this. But whenever a comparison makes one side look perfect, I'd ask who isn't in the picture. In this case it's the cook. In the first restaurant, the cook knows ahead of time every dish that will ever be ordered, and can prepare. In the second one, anything may come through the door, including an order for ten thousand omelettes on a single slip of paper. We'll go and visit the cook in a while, and find that he has a few things to say.

## 4. Where the graph comes in

Why is it called *Graph*QL?

Take a piece of paper, draw a dot for every thing you have, and draw a line wherever two things belong together. A city has forecasts, so there's a line from the city to each of its forecasts. A forecast is about a city, so you can walk the line backwards as well.

```mermaid
flowchart LR
    S([You start here]) --> C((City))
    C -- forecasts --> F((Forecast))
    F -- city --> C
```

Mathematicians call such a drawing a **graph**. The dots are **nodes** and the lines are **edges**. It has nothing to do with the graphs that show stock prices.

Now read our query again, and you'll see that it's a walk through this drawing. Start at the cities. Pick up the name. Follow the line to the forecasts, and pick up the temperature there. Each time you open a curly bracket, you're walking along a line to another dot.

So the two styles make you see the same data differently. In REST you see a collection of _things_, each with its address. In GraphQL you see things _and the connections between them_, and the connections are what you travel on.

There's a trap in this picture. Look at the arrows: from the city you can get to the forecast, and from the forecast back to the city. So how long can a walk be? Hold that thought until section 10.

## 5. A list of everything you may ask

If the client may ask for anything it likes, how does it know what there is? The second restaurant needs its list of ingredients. In GraphQL this list is called the **schema**, and it's the agreement between the two sides.

The book's library builds the schema from Python code, so you never get to see it written out. That's a pity, because it reads well. Here's a piece of [ours](../weather-api/src/graphql/schema.graphql): `[beyond chapter]`

```graphql
type City {
  uuid: ID!
  name: String!
  forecasts(days: Int! = 3): [Forecast!]
}

type Query {
  cities(
    search: CitySearch
    sort: String! = "name"
    page: Int! = 1
    pageSize: Int! = 10
  ): [City!]
}
```

You can nearly read it aloud. There's a type called `City`. It has a `name`, which is a piece of text. It has `forecasts`, and you may say for how many days, and if you don't, you get three. The square brackets mean a list. And `Query` is the front entrance: everything you can start with is listed there.

The exclamation mark is a promise: _this will never be `null`_. So `name: String!` means that a city always has a name. You might think that a good server would put exclamation marks on everything, to be as reliable as possible. In section 8 we'll see why that's a bad idea.

Which comes first, the list or the kitchen? Some people write the schema and then the code that fulfils it. That's **schema-first**, and we do it that way, because you can see the whole agreement on one page. Others write code and let a library produce the schema. That's **code-first**, and it's what the book does. You end up in the same place.

What do we gain from all these types? Suppose your finger slips, and you ask for `nam`. In many systems you'd get back nothing, or `undefined`, and spend half an hour looking for the reason. Here the server compares your query with the schema before it does any work at all, and it tells you: `[beyond chapter]`

```json
{
  "errors": [
    {
      "message": "Cannot query field \"nam\" on type \"City\". Did you mean \"name\"?"
    }
  ]
}
```

That's the same service that a type checker does for a program. The mistake is found by reading, before anything has run.

## 6. Inside the kitchen

A query has arrived. What happens to it?

First the server **parses** it. Is this GraphQL at all, or did someone forget a bracket? Then it **validates** it, which is the comparison with the schema we've just seen. If either of those fails, the query goes straight back. Only then does the server **execute** it.

And how do you execute a form with holes in it? You need someone who can fill the holes. For each field there's a function whose job is to get the value of this one field. It's called a **resolver**. The server walks through the query from the outside to the inside, and at each field it calls the resolver:

```mermaid
flowchart LR
    Q["cities"] --> A["Cairo"]
    A --> A1["name: Cairo"]
    A --> A2["forecasts"]
    A2 --> A3["temperature: 16"]
    Q --> B["Istanbul"]
    B --> B1["name: Istanbul"]
    B --> B2["forecasts"]
    B2 --> B3["temperature: 11"]
```

In our API, this is what it looks like for a city (a little shortened, the whole thing is in [resolvers.ts](../weather-api/src/graphql/resolvers.ts)): `[beyond chapter]`

```ts
const toCity = (city) => ({
  ...city, // name, country and so on are already there
  forecasts: async ({ days }, context) => {
    // runs only if the query asks for forecasts
    const forecasts = await context.forecasts.load(city.uuid);
    return forecasts.slice(0, days);
  },
});
```

Look at the difference between the two parts. The name is simply there. But `forecasts` is a function, and a function does nothing until somebody calls it. If your query doesn't mention forecasts, then nobody calls it, and nobody goes to look for the weather. So the client pays only for what it orders, and that comes about almost by itself, just from putting functions in the right places.

The resolver also hides where the data comes from. It may ask a database, or call an old REST service in the basement. The client can't tell. That's why some companies put GraphQL in front of a whole crowd of services as a single front door.

## 7. Renaming Tokyo

So far we've only looked at things. Let's change something, and follow the book as it renames a city. If you want to do it along with me, start our weather-api and open http://localhost:3000/graphiql. (That's Graph*i*QL with an _i_, a page for trying out queries. Whoever chose that name never had to say it on the telephone.)

### Finding it

To change a city, we have to be able to point at it, so we need its identifier:

```graphql
query GetCityUUID {
  cities {
    uuid
    name
  }
}
```

Two fields for each city, and among them is the one we're after: Tokyo, `e6036616-dbae-4b96-956c-06ff7b479322`.

### Getting permission

In REST, writing was done with other HTTP methods. Here we only have `POST`, so the text has to say that we want to change something. It does so with the word **`mutation`**:

```graphql
mutation GetJWT {
  obtainJwt(username: "admin", password: "admin") {
    token {
      token
    }
  }
}
```

```json
{ "data": { "obtainJwt": { "token": { "token": "eyJhbGciOiJIU..." } } } }
```

You'll recognise the result. It's the sealed note from [the REST chapter](./01-rest.md#8-how-to-recognise-someone-youve-forgotten), and it goes into the same header, `Authorization: Bearer ...`. GraphQL didn't need to invent anything here.

And see how this action has a proper name, `obtainJwt`. In REST we had a few verbs for everything, and if you wanted to "approve" or "merge" something, you had to squeeze it into one of them. In GraphQL you make up a name that says what you intend.

### Changing it

```graphql
mutation RenameCity($city: UUID = "e6036616-dbae-4b96-956c-06ff7b479322") {
  updateCity(data: { uuid: $city, name: "Tokio" }) {
    name
  }
}
```

```json
{ "data": { "updateCity": { "name": "Tokio" } } }
```

Two things are worth a look. A mutation has curly brackets at the end, just like a query, so you can say what you want to see after the change. Here it's only the name.

And there's `$city`, a **variable**. Why not write the identifier directly into the text? In this example you could. But think of a real program, where the value comes from an input field that some stranger types into. If you glue that into your query, then somebody will type a quotation mark followed by a query of their own, and your server will obediently run it. With a variable, the text of the query stays as it is and the value travels separately, so a value can never turn into an instruction. `[beyond chapter]`

### Three things at once

Now something that REST can't do. We'll create a city, rename one and delete one, all in a single request:

```graphql
mutation CUDCity($city: UUID = "e6036616-dbae-4b96-956c-06ff7b479322") {
  createCity(
    data: {
      name: "Warsaw"
      country: "Poland"
      region: "Europe"
      timezone: "Europe/Warsaw"
      latitude: 52.249782
      longitude: 21.012176
    }
  ) {
    uuid
    name
  }
  updateCity(data: { uuid: $city, name: "Tokio" }) {
    uuid
    name
  }
  deleteCity(data: { uuid: $city }) {
    uuid
  }
}
```

Let's keep count. We start with 6 cities. Warsaw arrives, and there are 7. Tokyo becomes Tokio (which it already was, after the previous step), so there are still 7. Then Tokio is deleted, and we're back to 6.

But wait. How do we know that they happen in this order? If the server did them all at the same time, it might delete the city first, and then there'd be nothing to rename. So GraphQL makes a promise: mutations in one request run **one after the other**, from top to bottom. The fields of a query may be fetched side by side, because looking at things in a different order doesn't change what you see. `[beyond chapter]`

One thing it does _not_ promise. If the third one fails, the first two aren't undone. Warsaw stays. It's a list of errands, and if the last shop is closed, you still have the bread. `[beyond chapter]`

If you're typing along on our weather-api, you'll need to write two things differently. The identifier is an argument of its own, `updateCity(uuid: $city, data: {name: "Tokio"})`, and the variable has the type `ID!`. And `obtainJwt` hands you `access` and `refresh` directly. `[beyond chapter]`

## 8. Half an answer

Let's do something silly on purpose. Our weather-api can predict seven days. I'll ask it for ninety-nine, and in the same request I'll ask for something perfectly reasonable:

```graphql
{
  a: cities {
    name
    forecasts(days: 99) {
      temperature
    }
  }
  b: cities(search: { region: "africa" }) {
    name
  }
}
```

(The `a:` and `b:` are **aliases**. I'm using `cities` twice, and the answer can't have two entries with the same name, so I give them names of my own.)

Now you're the server. In REST you'd have to pick a status code. Will you say `400`, because ninety-nine days is nonsense? But part `b` was fine! Will you say `200`? But something failed! One number for the whole answer isn't enough, because the answer has several parts, and each has its own fate.

GraphQL doesn't try. It sends what worked, and next to it a list of what didn't (I've kept only the first city): `[beyond chapter]`

```json
{
  "errors": [
    {
      "message": "days: Too big: expected number to be <=7",
      "path": ["a", 0, "forecasts"]
    }
  ],
  "data": {
    "a": [{ "name": "Cairo", "forecasts": null }],
    "b": [{ "name": "Cairo" }]
  }
}
```

There's a hole where the forecast should be, and `path` tells you which hole: in `a`, at city number 0, the field `forecasts`. Your app can show everything else and write "no forecast available" in that one place.

And the status code is `200`. That feels wrong at first. But think of the status as a statement about the _parcel_. It was delivered. Whether everything inside is in one piece, you'll find out when you open it. So if you come from REST, you have to give up an old habit: **a `200` doesn't mean that it worked. Look for `errors`.** The people who write the standard aren't entirely happy with this either, and a draft from 2024 moves away from always sending `200`.

### What the exclamation mark can do to you

Now we can settle the matter from section 5. Suppose we'd written the forecasts with an exclamation mark at the very end, `[Forecast!]!`, and so promised that this field is never `null`. And then a forecast fails.

GraphQL can't put `null` there, because we promised. It has no forecast either. So it does the only thing left that keeps the promise: it throws away the whole _city_, because a city without its forecasts mustn't exist. If the city has been promised as well, the list has to go, and so on upwards. One missing temperature, and in the worst case the entire answer is empty.

It's like a chain of people who have all sworn never to come back with empty hands. If the last one fails, none of them come back.

So a promise is worth making only if you can keep it. A city's name is there for certain. A forecast that has to be fetched from somewhere can always fail, and it's better to say so. `[beyond chapter]`

## 9. The waiter who kept walking

It's time to visit the cook. Take our first query, the harmless one:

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

We saw how it's executed. For each city the server calls the resolver for `forecasts`, and the resolver does its job and asks the database for the forecasts of _its_ city. It's a small, neat function. You could stare at it all day and not find anything wrong with it.

Let's count how often we go to the database. Once for the list of cities. Then once for Cairo, once for Istanbul, once for Mexico City, and so on:

$$\text{trips} = 1 + n$$

For six cities that's 7 trips. All right. For a thousand cities it's 1,001, and the poor database is on its knees. This is known as the **1 + n problem**, or n + 1 if you like it the other way round. What makes it nasty is that no single piece of the code is wrong. The mistake is in the _pattern_, and you can only see that from further away.

Now imagine a waiter with a table of six people who all want coffee. He takes the first order, walks to the kitchen, comes back with one coffee, takes the second order, walks to the kitchen... Every trip is done perfectly, and you want to scream.

What does a good waiter do? He goes around the table, writes everything down, and walks _once_. And we can teach our resolvers the same thing. Instead of going to the database, each resolver leaves a note: "I need the forecasts for Cairo." When everyone has left their note, one helper collects them all and makes a single trip. Such a helper is called a **data loader**. The book uses a ready-made extension of its library for this and points to data loaders in a footnote. Ours is in [context.ts](../weather-api/src/graphql/context.ts). `[beyond chapter]`

When I ran that query on our API, the log had one line in it:

```text
[database] forecasts of 6 cities
```

With the trip for the list, that's 2, whether there are six cities or sixty. `[beyond chapter]`

You can make the same mistake in REST, of course. But there you write the code for each answer yourself, and you'd probably notice that you're asking a thousand times. Here the _client_ puts the query together, and it has no idea what it's doing to your kitchen. `[beyond chapter]`

## 10. A stranger writes the questions

This is the part that would keep me awake if I ran such a server.

In REST, I decide which questions can be asked. I can go through them one by one and make sure that none of them is too expensive. In GraphQL, _you_ write the question, and I've never met you.

### Going in circles

Remember the drawing in section 4, where you could walk from the city to the forecast and back to the city? Nobody said that you have to stop.

```graphql
{
  cities {
    forecasts {
      city {
        forecasts {
          city {
            forecasts {
              city {
                name
              }
            }
          }
        }
      }
    }
  }
}
```

It's a perfectly legal query. It's also absurd: which city is Cairo's forecast for? Cairo. And what's the forecast there? But the server doesn't see the joke, and it works everything out. With 10 cities and 3 forecasts for each, every round trip multiplies the number by 3: `[beyond chapter]`

$$10 \times 3 \times 3 \times 3 = 270$$

So there are 270 names in the answer, and they're the same 10 names over and over. Each further round costs the attacker a couple of dozen characters of typing. Let's see what it costs us:

| Rounds | Names in the answer |
| ------ | ------------------- |
| 3      | 270                 |
| 4      | 810                 |
| 5      | 2,430               |
| 10     | 590,490             |

The book calls this a **recursive query attack**. The defence is simple once you've seen the danger: limit how deep a query may go. Ours allows five levels, and it answers `The query has 8 levels, but only 5 are allowed.` before a single resolver has been called. `[beyond chapter]`

### Going wide

You could also stay on the ground and spread out. With aliases, the same field can be used as often as you like:

```graphql
query AliasQuery {
  Cairo: cities(filters: { name: { exact: "Cairo" } }) {
    uuid
    name
  }
  Sydney: cities(filters: { name: { exact: "Sydney" } }) {
    uuid
    name
  }
}
```

It's a handy feature, and there's nothing wrong with two. But what about a thousand? Now think of the rate limit from the REST chapter, the one that counts requests per minute. How many requests is this? _One._ The guard at the door counts people, and this person is carrying a thousand suitcases. If they contain a thousand guesses at a password, you'll wish you'd counted suitcases. `[beyond chapter]`

This is a **batch attack**, and the book suggests a limit on the number of operations in one request, three for example. It also helps to stop queries that take too long, and to lock out clients who keep sending expensive ones.

### The strictest answer

There's a way to be rid of nearly all of this. If the only one who uses your API is your own app, then you know every query it'll ever send. So make a list, and refuse everything that isn't on it, with a `403`. That's an **allowlist**. To compare queries properly, the server first tidies them up: it removes the spaces and puts everything into alphabetical order. That way the same question in a different handwriting is still recognized. While you're developing, you leave the list switched off, so that you can play.

It's a little funny when you think about it. We went to all this trouble so that clients could ask anything they like, and the safest thing to do is to let them ask only what's on a list. But the freedom isn't lost. Your developers have it while they're building the app, and strangers don't have it afterwards.

### Who may do what?

In REST we could put a guard in front of an address: only administrators may `POST` to `/api/cities`. Here everybody comes through the same door, whether they want to read the weather or delete Tokyo. So the guard has to stand further inside, at each single field. In the book it looks like this:

```python
create_city: CityType = create(
    CityInput,
    permission_classes=[IsAuthenticated, IsAdmin]
)
```

And you mustn't forget one. In a graph there may be several paths to the same dot, and it doesn't help to lock the front door of a room that also has a side door. `[beyond chapter]`

## 11. An API that describes itself

For the REST API, somebody had to write down what it can do, and keep that file up to date forever. But a GraphQL server already has such a description. It needs the schema to check queries. So why not let people ask for it?

```graphql
{
  __schema {
    types {
      name
    }
  }
}
```

```json
{
  "data": {
    "__schema": { "types": [{ "name": "Query" }, { "name": "CityType" }] }
  }
}
```

(The real list is longer.) This is called **introspection**, and everything that belongs to it starts with two underscores. When GraphiQL completes your words as you type and shows you its documentation, it hasn't been told anything about weather. It asked.

Of course, whatever is convenient for your friends is convenient for burglars too. An attacker gets a complete floor plan of your house. So the usual advice is to have introspection and GraphiQL while you develop and to switch them off in production. But don't mistake that for a lock. The book mentions a tool called Clairvoyance that can work out a schema even when introspection is off. What people mustn't see needs a permission check.

### Why there's no version 2

In REST, versions were a headache. GraphQL APIs mostly do without them, and you can work out for yourself why.

Suppose I add a field, `population`, to every city. In REST, everyone who asks for a city now gets a population, whether they're ready for it or not. In GraphQL, an old app sends the same form as yesterday. The form doesn't mention `population`, so the answer doesn't either, and the app never learns that something has changed. You can keep adding things forever without disturbing anybody. It's only when you take something _away_ that you have to be careful. And nobody forces you: GitHub, for example, does occasionally put versions on its fields.

## 12. Where did the work go?

Let's collect the advantages. The client gets exactly what it needs, in one trip, and that's a blessing on a phone. A screen can change without anyone touching the server. The documentation can't be out of date, because it _is_ the schema. And you can hide a whole zoo of old services behind a single friendly entrance.

Now the bill, which I promised in section 2.

**Storing answers got hard.** In REST, the address said what the question was, so any machine along the way could keep a copy of the answer. Now there's one address for everything, and from the outside all questions look alike. All that machinery for copies, which the web gave us for free, can't help us here, and we have to arrange something ourselves.

**Rate limiting got hard**, because requests no longer have a similar size. **Status codes say very little**, and a tool that only watches for them will report that everything is wonderful. **Files don't fit in** at all: the specification doesn't cover uploads, so most people build an ordinary address next to it, or send the file as text and make it bigger. And there are the 1 + n trips, the depth limits and the permissions on each field, which are all the cook's problem now.

If you put the two lists side by side, you see something rather satisfying. _The work hasn't disappeared. It has moved from the client to the server._ `[beyond chapter]` That tells you when to use it. If you have a lot of different clients, then you do the work once on the server and all of them benefit. That was exactly Facebook's situation. If you have a single client, and you write both sides yourself, then you've mostly moved the work from your left hand to your right.

So take GraphQL when there are many kinds of screens, when the data is richly connected, or when you want one entrance to many sources. The authors also like it for quick prototypes. Stay with REST when your API is public and simple, or when the same answers go to everybody and you want them stored close to the readers `[beyond chapter]`. And you can have both. Our weather-api does, with two doors that lead to the same kitchen.

### Where people trip

- Leaving GraphiQL open to the public. In the book's service it's only there during development.
- Believing that GraphQL can't over-fetch. It can, if the client asks for more than it needs. It only makes it less likely.
- Spreading GraphQL over several addresses. It's possible, but it goes against the idea.
- Forgetting about browsers. Another website might send requests in your name (this is called cross-site request forgery, or CSRF), and the server has to protect you from it.
- Trusting generated create, update and delete functions with complicated rules. They're fine for simple cases.

The book trips in a few places, too. In Example 6-9 the city is still called "Tokyo" after it was renamed to "Tokio". The explanation of the 1 + n problem starts out with cities and ends up with articles and comments. And Example 6-13 says `rise` where Python wants `raise`.

## 13. Now you explain it

The same game as last time. Find somebody who knows REST, or a patient cat, and explain it without the fancy words.

1. Explain why a limit of 1,000 requests per minute protects a REST API quite well and a GraphQL API rather badly.
2. Explain why a list of 50 cities with forecasts can mean 51 trips to the database, although every line of the code is sensible, and how to get it down to 2.
3. Explain why a new field doesn't disturb old apps, and why a `200` doesn't mean that everything worked.

<details>
<summary>What I would say</summary>

1. In REST, I decided what one request can cost, so counting requests is a fair way of counting work. In GraphQL, you decide. You can go around in circles or ask for the same thing a thousand times under different names, and it's still one request. So I have to measure how deep and how wide the question is.
2. One trip gets the list. Then each city looks after its own forecast, and since none of them knows about the others, they go one by one: 1 + 50. If they leave notes instead, and a helper collects the notes and goes once, it's 1 + 1.
3. An old app sends its old form, and the form doesn't mention the new field, so it's not in the answer. And the `200` only says that the parcel has arrived. An answer has many parts, and some can fail while others work. The list of what failed is inside, under `errors`.

</details>

**If you remember only three things**

- A query is the answer with the values rubbed out, and the server fills them in, one resolver per field.
- The answer can be partly right. Look for `errors`, whatever the status code says.
- The client gets the freedom, and the server gets the work: 1 + n trips, expensive queries, storing answers, and a permission check at each field.

To see it for yourself, start the [weather-api](../weather-api/README.md), open http://localhost:3000/graphiql, and try to annoy it with a query that's too deep. After that there are [exercises](../exercises/02-graphql/), with a complete GraphQL server in one small file.

---

## 14. Tables to look things up

### Words

| Word          | Meaning                                                                               |
| ------------- | ------------------------------------------------------------------------------------- |
| Schema        | The list of everything that exists, with types                                        |
| Type          | The shape of some data. _Input types_ go in, _output types_ come out                  |
| Scalar        | A single value: `Int`, `Float`, `String`, `Boolean`, `ID`, or one you define yourself |
| Field         | One piece of data you can ask for. It may take arguments                              |
| Selection set | The fields between `{` and `}`                                                        |
| Document      | The text that the client sends                                                        |
| Query         | Reads something                                                                       |
| Mutation      | Changes something                                                                     |
| Subscription  | Keeps sending you news when something happens, often over a WebSocket                 |
| Resolver      | The function that gets the value of a field                                           |
| Variable      | A value that travels separately from the text, such as `$city`                        |
| Alias         | Your own name for a field in the answer                                               |
| Introspection | Asking the API about its schema                                                       |

### Reading and changing data

|        | REST                        | GraphQL, as in the book              |
| ------ | --------------------------- | ------------------------------------ |
| Create | `POST /api/cities`          | `createCity(data: {...})`            |
| Read   | `GET /api/cities`           | `cities {...}`                       |
| Update | `PATCH /api/cities/{uuid}`  | `updateCity(data: {uuid: ..., ...})` |
| Delete | `DELETE /api/cities/{uuid}` | `deleteCity(data: {uuid: ...})`      |

### Attacks and what helps

| Attack              | What happens                                         | What helps                                                        |
| ------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- |
| Introspection abuse | Somebody reads your whole schema                     | Switch it off in production, publish the documentation separately |
| Undesirable query   | An expensive question, or one that reveals something | An allowlist                                                      |
| Recursive query     | Going round in circles                               | A limit for the depth                                             |
| Batch query         | Very many operations or aliases in one request       | A limit for the number, and a time limit                          |

### Three styles side by side

The first two columns come from chapters 5 and 6. The book gets to gRPC in chapter 8, so most of that column is `[beyond chapter]`.

|                                  | REST                                   | GraphQL                                    | gRPC `[beyond chapter]`           |
| -------------------------------- | -------------------------------------- | ------------------------------------------ | --------------------------------- |
| You think in                     | Things                                 | Things and their connections               | Functions that you call           |
| Addresses                        | Many                                   | Typically one                              | One per method                    |
| Who decides what's in the answer | The server                             | The client                                 | The server                        |
| Format                           | Usually text, such as JSON             | Usually JSON                               | Binary (Protocol Buffers)         |
| Storing answers                  | Built into HTTP                        | Hard, you arrange it yourself              | Not built in                      |
| When something fails             | HTTP status codes                      | `errors` in the answer, usually with `200` | Its own status codes              |
| New versions                     | No agreed way                          | You add fields                             | You add numbered fields           |
| Documentation                    | Written or generated, such as OpenAPI  | The schema                                 | The `.proto` file                 |
| Good for                         | Public APIs, systems you don't control | Phones, connected data, many sources       | Traffic between your own services |

Back to [REST](./01-rest.md) or to the [list of chapters](./README.md)
