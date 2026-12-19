# Exercises of chapter 2: GraphQL

First read [the chapter](../../notes/02-graphql.md). This is a second, smaller GraphQL server, with everything in one file: [server.ts](./server.ts). Run everything in the folder `exercises`, after `npm install`.

```bash
npx tsx 02-graphql/server.ts
npx tsx 02-graphql/client.ts
```

The first command starts the API, the second one (in another terminal) sends some queries to it. You can write your own at http://localhost:3006. (That page loads its scripts from the internet.)

## 1. Create, change, delete

Look at the resolvers `createCity`, `updateCity` and `deleteCity` in [server.ts](./server.ts). Then do it yourself on the page: create your own city and ask for nothing but its `id`.

**Think about it:** the client deletes the same city twice. The second time, there is an error, but the status is still `200`. Why?

<details>
<summary>Answer</summary>

The status belongs to HTTP, and for HTTP everything went fine: the request arrived and was answered. One GraphQL request can contain several operations, and some of them may work while others fail. So the errors are in the answer, in `errors`.

</details>

## 2. Page by page

`cities` doesn't give you everything, but a page. `limit` says how many, and `offset` how many to skip.

**Try it:** get the third page with two cities per page. What does `hasMore` say?

**Think about it:** you have read page 1. Now someone deletes Cairo, and you ask for page 2. Which city will you never see?

<details>
<summary>Answer</summary>

Delhi. All cities move up one place, so it's now on page 1, which you have already read. That is the weakness of `offset`. A *cursor* ("give me the two after Copenhagen") doesn't have this problem.

</details>

## 3. Your turn

Add a field `population: Int` to the type `City` and to the input. Why should it not have an exclamation mark?

<details>
<summary>Answer</summary>

With `Int!` in the input, every old client that doesn't send a population would suddenly get an error. New fields should be optional.

</details>
