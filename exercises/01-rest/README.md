# Exercise of chapter 1: REST

First read [the chapter](../../notes/01-rest.md). The REST API itself is bigger than an exercise, so it has its own folder: [weather-api](../../weather-api/README.md).

## One contract, two pages

An OpenAPI file is only a text file that describes an API. Different tools can turn it into different pages. Here are two of them, and they show the contract of our weather API:

```bash
npx tsx 01-rest/docs-server.ts
```

Open http://localhost:8080 and compare [Swagger UI](http://localhost:8080/swagger) and [ReDoc](http://localhost:8080/redoc). The pages load their scripts from the internet.

**Think about it:** which one would you give to a developer who sees your API for the first time, and which one to somebody who wants to test something quickly?

**Try it:** change a description in [openapi.yaml](../../weather-api/docs/openapi.yaml) and reload both pages. You didn't have to touch any code.

**Try it:** click on *Execute* in Swagger UI. It doesn't work here. Why not?

<details>
<summary>Answer</summary>

The contract says that the API has the same address as the page (`servers: - url: /`). But on port 8080 there are only the pages, the API is on port 3000. Start the `weather-api` and use http://localhost:3000/api/docs/v1, there the requests work.

</details>
