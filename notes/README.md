# Notes: how programs talk to each other

These notes explain the API styles from the book *Learning API Styles* by Lukasz Dynowski and Marcin Dulak (O'Reilly), in simple words and with code in TypeScript. They don't replace the book, which goes deeper, but you can read them without having it.

You only need to know a little JavaScript or TypeScript. Each chapter ends with a short summary, questions with answers, and things to try out.

| | Chapter | In one sentence | In the book | Exercises |
|---|---|---|---|---|
| 1 | [REST](./01-rest.md) | Everything is a thing with an address | Chapter 5 | [01-rest](../exercises/01-rest/) |
| 2 | [GraphQL](./02-graphql.md) | The client writes the order | Chapter 6 | [02-graphql](../exercises/02-graphql/) |

The code for both is in the [weather-api](../weather-api/README.md). The other styles (web feeds, gRPC, webhooks, WebSocket and messaging) get their notes when we build them.
