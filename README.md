# Learning API Styles in TypeScript

We implement the different API styles from the book *Learning API Styles* (O'Reilly, by Lukasz Dynowski and
Marcin Dulak) in TypeScript, with Node.js and Express. The book's own code is in Python.

This project is for learning purposes only. It isn't an official version of the book's code, and it isn't meant
for production.

## Progress

We follow the book from chapter 5 to the end.

| Chapter | API style | Status |
|---|---|---|
| 5 | REST | Done, see [weather-api](./weather-api/README.md) and the [notes](./notes/01-rest.md) |
| 6 | GraphQL | Done, see [weather-api](./weather-api/README.md) and the [notes](./notes/02-graphql.md) |
| 7 | Web feeds | Next |
| 8 | gRPC | Planned |
| 9 | Webhooks | Planned |
| 10 | WebSocket | Planned |
| 11 | Messaging | Planned |

## Run it

You need Node.js 22.

```bash
cd weather-api
npm install
npm run dev
```

Then open the API documentation at http://localhost:3000/api/docs/v1 and try out the requests there. GraphQL is at http://localhost:3000/graphiql.

## Folders

- [weather-api](./weather-api/README.md): our implementation, with diagrams and a table that shows where to find each topic.
- [notes](./notes/README.md): each API style explained in simple words.
- [exercises](./exercises/): small programs that go with the notes.
- [reference](./reference/README.md): the parts of the book's original Python code that we look things up in.

## Credits

The original code is from [ldynia/learning-api-styles](https://github.com/ldynia/learning-api-styles), which this
repository is a fork of. It is under the [MIT License](./reference/LICENSE).
