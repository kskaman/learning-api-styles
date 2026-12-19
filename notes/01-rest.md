# Chapter 1: REST, where everything is a thing with an address

In the year 2000, Roy Fielding was finishing his dissertation. The web had just grown from a few pages to many millions, and it hadn't fallen over. No company was in charge of it, and nobody had a plan of the whole thing. Browsers and servers were written by people who had never met. And still it worked.

Fielding asked: **why does this work so well, and can other software work like that?** He wrote down the rules he found and gave them a name, REST. Today it is the most popular way to build an API.

By the end of this chapter you'll know what those rules are, why nearly everybody breaks one of them, and how each idea looks in real code. We have built a small REST API for this, the [weather-api](../weather-api/README.md). Start it if you want to try things while you read:

```bash
cd weather-api
npm install
npm run dev
```

You can click through the examples at http://localhost:3000/api/docs/v1, without typing any commands.

**In this chapter**

1. [Think in things](#1-think-in-things)
2. [Addresses](#2-addresses)
3. [The six rules](#3-the-six-rules)
4. [How RESTful is it?](#4-how-restful-is-it)
5. [Designing the addresses](#5-designing-the-addresses)
6. [Create, read, update, delete](#6-create-read-update-delete)
7. [Protecting the server](#7-protecting-the-server)
8. [Who are you?](#8-who-are-you)
9. [Documentation](#9-documentation)
10. [When to use REST](#10-when-to-use-rest)

---

## 1. Think in things

When you program, you think in actions: `createCity()`, `getForecast()`. REST asks you to do one mental switch. Don't ask what your program *does*. Ask which **things** it has.

A weather service has cities, forecasts and users. In REST, such a thing is called a **resource**. It can be anything that you can give a name to: a document, a photo, an order, a person, even "the weather in Cairo today".

You do everything with two pieces of information:

```text
DELETE          /api/cities/7941b0df
what to do      with which thing
```

The address says *which thing*, and the HTTP method says *what to do with it*. There are only a few methods, and they mean the same for every thing. If you know how to delete a city, you also know how to delete a user.

That is why `POST /createCity` isn't good REST: the action is in the address, where the thing should be. And `GET /deleteCity?id=1` is even dangerous. `GET` promises that it is only looking. Search engines believe that promise and follow every link they find, and one day one of them will politely delete your whole database.

### The thing and the picture of the thing

Istanbul has more than 15 million inhabitants and lies on two continents. You can't send that through a cable. What you send is a *description*:

```json
{ "name": "Istanbul", "country": "Turkey", "latitude": 41.0082, "longitude": 28.9784 }
```

This is called a **representation**. The same thing can have several of them: JSON for a program, HTML for a person, a photo for a postcard. The header `Content-Type` says which one it is. Its value is a **media type**, such as `application/json`, `text/html` or `image/png`.

Now you can understand the strange name. Client and server send each other *representations*, and in this way the *state* of things is *transferred* from one to the other: **Re**presentational **S**tate **T**ransfer.

### Some things stand still, others move

- A **static** resource is the same for everybody, such as a logo. The server only has to hand over a file.
- A **dynamic** resource is put together for each request. `/user/profile` has one address, but Ana and Ben see different pages.

This matters later, when we talk about caching. You may keep a copy of the logo for a year. But whoever keeps a copy of Ana's profile had better not show it to Ben.

## 2. Addresses

The address of a resource is a **URI**, a *Uniform Resource Identifier*. There are two kinds, and the difference is easy to remember with a book:

| | Says | For a book | Example |
|---|---|---|---|
| **URL** (Locator) | *where* it is and *how* to get it | "Second shelf in the city library" | `https://example.com/book.pdf` |
| **URN** (Name) | *what* it is called, wherever it may be | Its ISBN | `urn:isbn:978-1-098-15399-1` |

If the library moves, the shelf is wrong, but the ISBN is still right. In daily life you mostly deal with URLs. `mailto:ana@example.com` is also one, by the way: it says how to reach Ana.

Let's take a URL apart:

```text
https://api.example.com:443/blog/2025/search?tag=api&sort=date#latest
```

| Part | Name | Meaning |
|---|---|---|
| `https` | Scheme | Which language do we speak? |
| `api.example.com` | Host | Which computer? |
| `443` | Port | Which program on this computer? If it's missing: 443 for `https`, 80 for `http` |
| `/blog/2025/search` | Path | Which thing? |
| `tag=api&sort=date` | Query | Any special wishes? |
| `latest` | Fragment | Where on the page should I scroll to? |

The fragment is a small curiosity: it **never reaches the server**. The browser keeps it to itself.

### What happens when you press Enter

Your browser first asks for the number behind the name, then connects to that computer, and only then asks for the page:

```mermaid
sequenceDiagram
    participant C as Browser
    participant D as DNS
    participant S as example.com
    C->>D: Where is example.com?
    D-->>C: Here is its IP address
    C->>S: Are you there? (TCP handshake)
    S-->>C: Yes!
    C->>S: GET /index.html
    S-->>C: 200 OK, here is the page
```

And this is what client and server say to each other. In HTTP/1.1, it's only text:

```http
GET /api/cities?page=2&page_size=1 HTTP/1.1
Host: localhost:3000
Accept: application/json
```

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 334

{"count":6,"next":"http://localhost:3000/api/cities?page=3&page_size=1", ...}
```

The first line says what it is about. Then come the headers, an empty line, and the content.

## 3. The six rules

Fielding called them *constraints*. That sounds like something annoying. But each one gives you something in return, and this is the interesting part:

| Rule | What you get for it |
|---|---|
| **1. Client and server are separate.** One shows, the other one stores | You can write a new app without touching the server |
| **2. Stateless.** Every request contains everything the server needs to know | Any server can answer any request |
| **3. Cacheable.** Each answer says whether you may keep a copy | Many requests don't have to be made at all |
| **4. Uniform interface.** The same methods and formats for all things | Learn it once, use it everywhere |
| **5. Layered.** There may be other machines in between, and nobody notices | You can add a proxy, a firewall or a cache later |
| **6. Code on demand** (optional). The server may send a program | The client can do new things without an update. That's how JavaScript gets into your browser |

### Rule 2 deserves a story

Imagine a bank in which you always have to go to the same clerk, because only *this* clerk remembers your business. If the clerk is ill, you're out of luck. If a hundred people are waiting in front of that counter, the clerk at the next one can only shrug.

In another bank, you bring a folder with all your papers. Any clerk can help you. Too many customers? The bank opens five more counters. A clerk goes home? You walk to the next one.

That's **stateless**: the server forgets you after every answer, and you bring the folder each time.

| | The request | Who can answer it? |
|---|---|---|
| **Stateful** | "Next page, please" | Only the server that remembers where you were |
| **Stateless** | "Page 3 of the cities, please. Here is my token" | Any server |

Nothing is free, though. The requests get bigger, because you always carry the folder with you. And things like a shopping cart have to live somewhere: either on the client, or as a resource of its own, `/carts/42`, in a database that all servers can see.

Note what is meant here: the server doesn't remember the *conversation*. Cities and orders are stored, of course.

### Rule 4 has a hidden part

The uniform interface consists of four smaller rules:

1. Each thing has an address.
2. You change things by sending representations.
3. Each message explains itself. `Content-Type: application/json` tells the receiver how to read it.
4. The answers contain **links** that show you what you can do next.

Number 4 is the one that nearly everybody ignores. That's the next section.

## 4. How RESTful is it?

In 2008, Leonard Richardson described four levels. You can picture them as a shop that gets better and better:

| Level | What you have | The shop |
|---|---|---|
| **0** | One address, everything is a `POST` | One small window. You shout what you want |
| **1** | An address for each thing | There are departments now |
| **2** | Also proper methods and status codes | Every department works in the same way |
| **3** | The answers also contain links | There are signs: "To the checkout", "Returns here" |

Level 3 has an awful name, **HATEOAS** (*Hypermedia As The Engine Of Application State*), and a lovely idea.

Think about how you use a web shop. Do you know its addresses by heart? Of course not. You open the front page and click on what is there. If the shop moves the checkout to another address tomorrow, you won't even notice.

A program could use an API in the same way:

```json
{
  "data": { "id": 123, "status": "processing", "item": "Laptop" },
  "_links": {
    "self":   { "href": "/orders/123",        "method": "GET" },
    "cancel": { "href": "/orders/123/cancel", "method": "POST" }
  }
}
```

The clever part comes when the laptop has been shipped. Then you can't cancel the order anymore, and the server simply **leaves out the `cancel` link**. The app sees no link and shows no button. The rule "you can only cancel before it's shipped" is in one place only, on the server.

### So why does hardly anybody do it?

Look at the APIs of Google or Meta: mostly no links. There are good reasons:

- **More work for the server.** For each answer it has to find out what this user may do with this thing right now.
- **More work for the client.** It has to read and follow links, instead of calling an address it knows.
- **More traffic.** The answers get longer, and you may need several requests to find your way.
- **No agreement.** There are several formats for links (HAL, Siren, JSON-LD and others).
- **You have to read the documentation anyway.** A link tells you *that* you can cancel. It doesn't tell you what it costs.

Strictly speaking, only an API at level 3 may call itself **RESTful**. The book calls the others **RESTless**. Our weather API is at level 2, like most of them, and that is good enough.

But look again at the answer in section 2. `"next": "http://localhost:3000/api/cities?page=3&page_size=1"` is a link! The client doesn't have to calculate the next page. It only follows `next` until it is `null`. A little bit of level 3 is useful everywhere.

## 5. Designing the addresses

These are the addresses for the cities in our API:

```text
/api/cities              all cities (a "collection")
/api/cities/{uuid}       one particular city
```

It looks so simple that you might think nobody had to decide anything. But there are four decisions in it.

**Plural or singular?** It's `cities` and not `city`, because it is a drawer with many cities in it, and `/cities/7941b0df...` is one sheet from this drawer.

But think before you follow a rule. For the past, the book uses `/history` and not `/histories`, because a city has only one past. For the future it uses `/forecasts`, since there is one for each day.

**Flat or nested?** Where do the forecasts belong?

```text
/api/cities/{uuid}/forecasts        nested
/api/forecasts?city={uuid}          flat
```

The nested version looks tidy. But what if you need the forecasts for three cities at once? With the flat one you can add that easily. Nesting is a promise about how things belong together, and such promises are hard to take back.

**A UUID or 1, 2, 3?** With `/orders/1042`, everybody can guess that there is a `/orders/1041`, and your competitor can count your orders. `7941b0df-ccf5-48bd-a525-5392170f5117` is practically impossible to guess. (You still have to check permissions!)

**Which version?** Someday you'll have to change something that breaks old clients. Then both versions have to live next to each other for a while. Where do you write the version?

| Way | Example | Comment |
|---|---|---|
| In the path | `/v1/cities` | Very common. Easy to see |
| In the query | `/cities?version=v1` | The book does it, and so do we. Easy to leave out |
| In a header | `Accept: application/vnd.weather.v1+json` | The address stays clean, but it's harder to try out |

If you don't say anything, our API gives you `v1`. If you ask for something that doesn't exist, you get a clear no:

```text
GET /api/cities?version=v9   ->   404  {"errors":["Invalid version in query parameter."]}
```

The whole check is only a few lines long: [apiVersion.ts](../weather-api/src/middleware/apiVersion.ts).

## 6. Create, read, update, delete

There are four things you can do with data. Together they are called **CRUD**, and you find them on every level:

| | Database | HTTP | Button in the app |
|---|---|---|---|
| **C**reate | `INSERT` | `POST` | Add |
| **R**ead | `SELECT` | `GET` | View, search |
| **U**pdate | `UPDATE` | `PUT`, `PATCH` | Edit |
| **D**elete | `DELETE` | `DELETE` | Remove |

Before we look at them one by one, we need a little story about a tunnel.

### The tunnel

You're on a train and tap on "Order". At that moment, the train enters a tunnel. No answer. Did the order go through? **You can't know.** Maybe the request got lost, maybe only the answer did. From your seat, both look the same.

May the app simply send it again? That depends on two properties:

- **Safe**: it only looks. You can ask as often as you like.
- **Idempotent**: doing it twice has the same effect as doing it once.

An elevator button is idempotent. Press it ten times, and one elevator comes. A vending machine isn't. Press it ten times, and you have ten bars of chocolate.

| Method | Safe | Idempotent | Cacheable | After the tunnel |
|---|---|---|---|---|
| `GET` | Yes | Yes | Yes | Just ask again |
| `PUT` | No | **Yes** | No | Send it again. "The name is Oslo" is still true the second time |
| `DELETE` | No | **Yes** | No | Send it again. Gone is gone |
| `PATCH` | No | Not guaranteed | Normally not | "Set it to 5" is fine, "add 1" isn't |
| `POST` | No | **No** | Normally not | Careful! |

Two things that people often get wrong:

- **It's about the effect, not about the answer.** The first `DELETE` may say `200` and the second one `404`. It's still idempotent, because on the server the result is the same: the city is gone.
- **It's a promise, not magic.** HTTP doesn't check it. If you write a `GET` route that deletes something, it deletes something.

What do you do with `POST`, then? Let the client invent an id for the order and send it along. If the same id comes a second time, the server knows: I already have that. This is called *request deduplication*.

### A request travels through our code

Every request passes a row of stations. They are in [app.ts](../weather-api/src/app.ts), from top to bottom:

```mermaid
flowchart LR
    R([Request]) --> V[Known<br/>version?] --> A[Is the<br/>token valid?] --> L[Too many<br/>requests?]
    L -- "GET the list" --> C{In the<br/>cache?}
    L -- "GET one city" --> G
    L -- "change something" --> AD[Is it<br/>an admin?]
    C -- yes --> X([Response])
    C -- no --> G[Controller<br/>checks the data]
    AD --> G --> S[Service<br/>does the work] --> D[(Cities)]
    S --> X
```

Nearly every station may send the request back. This way of thinking is called **defensive programming**: whatever comes in from outside is wrong or evil until you have checked it. You don't do this because your users are bad people. You do it because *one* of them is, and because the others make typos.

The functions in [city.controller.ts](../weather-api/src/controllers/city.controller.ts) all follow the same three steps, so once you understand one of them, you can read them all:

```ts
export function createCity(req: Request, res: Response) {
  // 1. Check the data
  const input = validate(citySchema, req.body)
  // 2. Do the work
  const city = cityService.createCity(input)
  // 3. Answer
  res.status(201).location(`/api/cities/${city.uuid}`).json({ results: [serializeCity(city)] })
}
```

### Create

```http
POST /api/cities HTTP/1.1
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{"name":"Oslo","country":"Norway","region":"Europe","timezone":"Europe/Oslo","latitude":59.9139,"longitude":10.7522}
```

```http
HTTP/1.1 201 Created
Location: /api/cities/6a14bd89-cbe9-4a63-84a7-d96b58692db9
```

Note three details:

- You send the request to the **collection**, `/api/cities`. The new city doesn't have an address yet, because the server invents the UUID.
- The status is **`201`** and not just `200`: something new has come into being.
- The header **`Location`** says where you can find it.

And if the data is wrong? This is the answer to `{"name":"Oslo","latitude":999}`:

```json
{"errors":[
  "country: Invalid input: expected string, received undefined",
  "region: Invalid input: expected string, received undefined",
  "timezone: Invalid input: expected string, received undefined",
  "latitude: Too big: expected number to be <=90",
  "longitude: Invalid input: expected number, received undefined"
]}
```

All mistakes at once! An API that tells you only one at a time makes you send the request five times. You know this from forms that you have hated.

One more trap: what if somebody sends `"deleted": true` or their own `"uuid"`? We only take the fields that are in our list, [citySchema](../weather-api/src/validation/city.validation.ts), and ignore everything else. Never put a request into the database just as it came.

### Read

`GET /api/cities` gives you cities. But clients always have special wishes, and for that there is the query:

```text
GET /api/cities?fields=name&search_region=Africa&sort=-name
```

| Parameter | Wish |
|---|---|
| `fields=name` | Only the name, please |
| `search_region=Africa` | Only cities in Africa |
| `sort=-name` | Sorted by name. The minus means from Z to A |

```json
{"count":1,"next":null,"previous":null,"results":[{"name":"Cairo"}]}
```

Choosing fields is called a **partial response**. Remember it: in the next chapter, GraphQL makes a whole API style out of this one idea.

**Page by page.** With six cities, you can send them all. With six million you can't. So there are pages:

```text
GET /api/cities?page=2&page_size=1
```

```json
{
  "count": 6,
  "next": "http://localhost:3000/api/cities?page=3&page_size=1",
  "previous": "http://localhost:3000/api/cities?page=1&page_size=1",
  "results": [{ "name": "Istanbul", "country": "Turkey", "...": "..." }]
}
```

The server needs an upper limit, in our case 100. Otherwise, someone will ask for `page_size=6000000`, and your pagination was for nothing.

Pages also have a weakness. While you are reading page 1, somebody deletes a city from it. Now everything moves up one place, and one city slips from page 2 to page 1 without you ever seeing it. For lists that change all the time, a **cursor** is better. Instead of "page 2" you say "the ten cities after Istanbul", and then it doesn't matter what has moved.

### Update

There are two methods for this, and the difference is a popular question in job interviews:

- **`PUT`** replaces the whole thing. You hand in a new sheet.
- **`PATCH`** changes a part of it. You correct one line on the old sheet.

Let's send the same body, `{"latitude": 59.9}`, with both of them:

```text
PATCH /api/cities/6a14bd89...   ->  200, only the latitude has changed
PUT   /api/cities/6a14bd89...   ->  400, name, country, region, timezone and longitude are missing
```

The `PUT` is right to complain. "Replace the city with this" would mean that it no longer has a name.

In the code, both use the same rules. For `PATCH`, every field is simply optional: `citySchema.partial()`.

### Delete

What does "delete" mean? That's a better question than it seems.

- **Hard delete**: gone for good.
- **Soft delete**: we put a flag on it, `deleted: true`, and hide it in the list. The data is still there, so it could be brought back, and old orders that point to it still work.

Our API does a soft delete, unless you say `?soft_delete=false`. These are four requests, one after the other:

```text
DELETE /api/cities/6a14bd89...                     ->  200, "deleted": true
DELETE /api/cities/6a14bd89...                     ->  412, it is already soft deleted
DELETE /api/cities/6a14bd89...?soft_delete=false   ->  200, now it's really gone
DELETE /api/cities/6a14bd89...?soft_delete=false   ->  404, there is no such city
```

Be careful with soft deletes when it comes to personal data. If someone has the right to be forgotten, a hidden row in your database isn't forgotten.

### Choosing the right status code

Three questions lead you to it: *Did it work? If not, whose fault is it? What should the client do now?*

| Code | Meaning | What the client should do |
|---|---|---|
| `200` OK | Here you are | Be happy |
| `201` Created | It's new, see `Location` | Remember the address |
| `400` Bad Request | Your data is wrong | Correct it. Sending the same again is pointless |
| `401` Unauthorized | I don't know who you are | Log in |
| `403` Forbidden | I know you. You may not do this | Give up. Logging in again doesn't help |
| `404` Not Found | There is no such thing | Check the address |
| `405` Method Not Allowed | Not with this method | Look at the header `Allow` |
| `412` Precondition Failed | The thing isn't in the right state | Look at it again. (Many APIs use `409` Conflict for this) |
| `429` Too Many Requests | Slow down | Wait. `Retry-After` says how long |
| `500` Internal Server Error | *Our* fault | Try again later |

With `500`, less is more. Our API writes the details into its own log and tells the client only `Internal server error.` An error message with file names and database queries is a gift to attackers.

## 7. Protecting the server

### Rate limiting: not so fast

One client in an endless loop can keep your server busy all by itself. So we count. Without a token, you get 1,000 requests per minute, and every answer that isn't from a logged-in user says how many are left:

```http
RateLimit-Limit: 1000
RateLimit-Remaining: 999
RateLimit-Reset: 60
```

When nothing remains, you see this:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60

{"errors":["Too many requests, please try again later."]}
```

But whom do we count? Our API uses the IP address, and that isn't perfect. Everyone in an office often has the same one, so they share the limit. And if there is a load balancer in front, the server sees only *its* address, unless you configure Express for that.

Many companies also earn money with limits: a few requests for free, and more if you pay.

### Caching: don't work twice

The cheapest request is the one that you don't have to work on. If a hundred people ask for the same list within half a minute, we only put it together once. Ask twice and look at the header `X-Cache`:

```bash
curl -i "http://localhost:3000/api/cities"
```

```text
1st time   X-Cache: MISS    worked out, and a copy kept for 30 seconds
2nd time   X-Cache: HIT     straight from memory
```

(In PowerShell, write `curl.exe` instead of `curl`.)

Now do an experiment. Ask for the list, create a city, and ask for exactly the same list again right away. *The answer hasn't changed.* Even `count` is still the old number. Is that a bug?

No, it's the price. A cache gives you speed and takes freshness. There is no general answer to how long you may keep something, only a question: **how bad would it be if this is 30 seconds old?** For a list of cities: not at all. For your bank balance: quite.

There can be caches in many places on the way: in the browser, at a CDN near the user, in the server. They work because `GET` promises only to look, and because each thing has its own address. With one address and `POST` for everything (level 0), they could hardly help you. This is the moment when good design pays off.

## 8. Who are you?

Two words that sound alike and are often mixed up:

| | Question | At the airport | If it fails |
|---|---|---|---|
| **Authentication** | Who are you? | Passport control | `401` |
| **Authorization** | May you do that? | Your boarding pass: seat 12A, not the cockpit | `403` |

In our API, everybody may read, and only an admin may change something. You can see both checks in [auth.ts](../weather-api/src/middleware/auth.ts).

### The wristband

Now there's a puzzle. Rule 2 says that the server forgets you after every answer. How can you be logged in, then?

Think of a festival. At the entrance you show your ticket once and get a wristband. After that, each guard only looks at the wristband. No one calls the entrance: "Do you know this person?" The wristband itself is the proof.

This wristband is the **JSON Web Token**, JWT for short. Here is the beginning of a real one from our API:

```text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTc5NzY5...
```

It looks like a secret code. It isn't one. There are three parts with dots in between, and the first two are ordinary JSON, only written in other letters (base64url):

| Part | Decoded | Says |
|---|---|---|
| **Header** | `{"alg":"HS256","typ":"JWT"}` | How it was sealed |
| **Payload** | `{"id":1,"type":"access","iat":1797691018,"exp":1797691318,"jti":"4250..."}` | Who you are, and from when until when it is valid |
| **Signature** | (bytes) | The seal |

The single entries in the payload are called **claims**. Do the math: `exp` minus `iat` is 300 seconds. This wristband is valid for five minutes.

Where does the seal come from? The server mixes the first two parts with a secret that only it knows:

```text
signature = HMAC-SHA256( header + "." + payload , secret )
```

Say you are user 2 and change `"id":2` to `"id":1` to become the admin. Then the seal doesn't fit anymore, and you can't make a new one, since you don't have the secret. All you get is a `401`: `Token is invalid or expired.`

> **The most important sentence about JWTs: they are sealed, not locked.**
>
> Everybody who has the token can *read* it. They just can't *change* it. So never put a password or anything else that is secret into it.

You can convince yourself. Paste your token into this line, and you can read it without knowing the secret:

```bash
node -p "Buffer.from('PASTE.YOUR.TOKEN'.split('.')[1], 'base64url').toString()"
```

### Why are there two of them?

The wristband has a weak spot: **whoever wears it gets in.** The guards don't look at your face. If someone steals your token, the server can't tell the thief from you.

So the token should be valid for a short time only. But who wants to type in a password every five minutes? That's why you get two:

- The **access token**, 5 minutes. You show it all the time, so it is easily lost. But it soon becomes worthless.
- The **refresh token**, 24 hours. You keep it safe and use it for one purpose only: to get a new access token.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: POST /api/jwt/obtain (username, password)
    S-->>C: access (5 min) and refresh (24 h)
    C->>S: POST /api/cities + access
    S-->>C: 201 Created
    Note over C,S: six minutes later
    C->>S: POST /api/cities + access
    S-->>C: 401, the token has expired
    C->>S: POST /api/jwt/refresh + refresh
    S-->>C: a new access token
    C->>S: POST /api/cities + new access
    S-->>C: 201 Created
```

### And what if I want to log out?

This is where the festival gets tricky. You can't make a wristband invalid from a distance, because nobody asks the entrance.

Our API has a compromise. `POST /api/jwt/revoke` puts the *refresh* token on a list of blocked ones, and the server looks at this list when somebody wants a new access token. The old access token still works until its five minutes are over, and then it's the end.

Did you notice? With this list, the server *does* remember something. In practice, pure statelessness often isn't enough. You can see it in [auth.service.ts](../weather-api/src/services/auth.service.ts).

### Other names that you will hear

- **OAuth 2.0**: "May this app look at your calendar?" It gives *other programs* limited access without them getting your password. It's about authorization.
- **OpenID Connect**: builds on OAuth and adds who you are. It's what "Log in with Google" uses.

### And all of this is worth nothing without TLS

A token travels with each request. Without encryption, anybody in the same café Wi-Fi may be able to copy it. So always use `https`.

Try it with `npm run dev:tls`. The browser will warn you, because we signed the certificate ourselves. That is like a passport that you have drawn yourself: the encryption works, but nobody confirms who you are. For real websites, an authority such as [Let's Encrypt](https://letsencrypt.org/) does that, for free.

Also, don't put tokens into the address. Addresses end up in the browser's history and in log files.

## 9. Documentation

You can build the most beautiful API in the world. If nobody understands it, nobody will use it.

For REST there is a common format for this, **OpenAPI** (formerly *Swagger*). It's a text file that both people and programs can read. This is a shortened piece of [ours](../weather-api/docs/openapi.yaml):

```yaml
openapi: 3.1.0
info:
  title: Weather API
  version: v1
paths:
  /api/cities:
    get:
      summary: List cities
      parameters:
        - name: page
          in: query
          schema: { type: integer, minimum: 1, default: 1 }
      responses:
        '200': { description: One page of the cities }
        '400': { description: A query parameter is invalid }
```

It is a **contract**: this is what you may send, and this is what you'll get. Tools can make many things from this one file: a page on which you can try out the API (Swagger UI), a client in your favourite language, or tests.

Who writes it? There are three ways:

| Way | Good | Bad |
|---|---|---|
| **Generated** from the code | Always up to date | It knows *what*, but not *why* |
| **By hand** | Says exactly what you mean | You have to remember to update it |
| **Generated, then finished by hand** | A quick start | Also grows old if nobody takes care of it |

Ours is written by hand. And remember: wrong documentation is worse than none, because people believe it.

## 10. When to use REST

### What speaks for it

- **Everybody knows it.** Every language, every tool and most developers speak HTTP.
- **It grows well.** Stateless servers are easy to multiply.
- **Caching is built in**, from the browser to the CDN.
- **You can see what is going on.** It's text. To find a bug, `curl` is often enough.

### What speaks against it

- **Few verbs.** "Delete" fits. But what about "cancel", "approve", "merge these two accounts"? Then you have to bend it a little, for example `POST /orders/123/cancel`.
- **Too much or too little.** One address gives you 40 fields when you need 2. Or you need five requests for a single screen.
- **No rule for versions.** Everybody does it differently, and changes hurt the clients.
- **Only the client may speak first.** The server can't say: "Listen, a storm is coming!"
- **You repeat yourself.** Every request carries everything along.

### So what do I choose?

| Your situation | Take |
|---|---|
| A public API, or you don't know who will use it | **REST** |
| You have clear things: cities, orders, users | **REST** |
| Many screens need many different pieces of data | [GraphQL](./02-graphql.md) |
| Your own services call each other all the time | gRPC |
| The server has news | Webhooks or WebSocket |

You don't have to choose only one. Many companies offer REST to the outside world and use something else on the inside. And if you aren't sure, start with REST. It isn't always the perfect choice, but rarely a bad one.

---

## Remember this

- A **resource** is a thing with an address. The address says which one, and the method says what to do.
- **Stateless** means that each request brings everything along. That's why ten servers are as easy as one.
- **Idempotent** means that twice has the same effect as once: `GET`, `PUT` and `DELETE` yes, `POST` no. That tells you what you may repeat after the tunnel.
- **`PUT`** replaces everything, **`PATCH`** changes a part.
- **`401`**: who are you? **`403`**: not you!
- A cache gives you speed and takes freshness.
- A JWT is **sealed, not locked**.
- Level 2 is enough for most APIs. Only level 3, with links, is truly RESTful.

## Check yourself

Try to answer before you open the solution. It's the best way to find out what you have really understood.

1. Someone suggests `POST /api/cities/delete/7`. What would you do differently?
2. The connection breaks during a `POST` and during a `PUT`. Which one may you simply send again, and why?
3. `DELETE` answers with `200` the first time and with `404` the second time. Why is it still idempotent?
4. A logged-in user who isn't an admin wants to delete a city. `401` or `403`?
5. You change the name of a city, and the list still shows the old one. What's going on?
6. Your API runs on one server and remembers in its memory which page each user is on. What happens when you add a second server?
7. May the user's email address be in a JWT?
8. You log out, but your access token still works. Is that a bug?

<details>
<summary>Answers</summary>

1. `DELETE /api/cities/7`. The action belongs in the method, and the address only says which thing.
2. The `PUT`. "The city looks like this" has the same result however often you say it. A second `POST` can create a second city.
3. Because it's about the effect on the server. After one call the city is gone, and after two calls as well. The answer may differ.
4. `403`. We know who it is, but they aren't allowed to. `401` would mean: I don't know who you are.
5. The answer comes from the cache and can be up to 30 seconds old.
6. "Next page, please" may reach the server that knows nothing about this user. That's why the request should contain the page number itself. It's the bank with the folder.
7. Technically yes, but everyone who gets hold of the token can read it. If you don't need it there, leave it out.
8. No, it's the price of the wristband. The server checks only the seal and the time. After at most five minutes it's over, and there is no new one.

</details>

## Try it yourself

Start the API and open http://localhost:3000/api/docs/v1. You can do all of this by clicking:

1. Find all cities in Asia and show only their names.
2. Try to create a city without logging in. Which code do you get?
3. Run `POST /api/jwt/obtain`, copy the value of `access`, click on *Authorize*, and create the city where you live.
4. Create the same city once more. What happens, and why is that useful after the tunnel?
5. Log in as `user` with the password `user` and try to delete it.
6. Wait more than five minutes and try again. Then get a new token with the refresh token.

**More:** [the exercise of chapter 1](../exercises/01-rest/)

Next: [Chapter 2, GraphQL](./02-graphql.md)
