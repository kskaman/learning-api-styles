# Reference

The original Python code of *Learning API Styles*, for chapters 5 to 11. It is here to look things
up while we write our own version, not to build on.

It comes from [ldynia/learning-api-styles](https://github.com/ldynia/learning-api-styles), see [LICENSE](./LICENSE).
The code of chapters 3 and 4 and the lab recordings are removed.

| Chapter | Guide | Code | Useful extras |
|---|---|---|---|
| 5. REST | [REST.md](./django/docs/REST.md) | [views](./django/app/core/api/rest/v1/views), [helpers](./django/app/core/helpers) | [OpenAPI spec](./django/docs/api/rest/api.resource-v1.schema.yaml), [tests](./django/app/tests/api/rest/v1), [exercise](./django/docs/solutions/rest-exercise.md) |
| 6. GraphQL | [GRAPHQL.md](./django/docs/GRAPHQL.md) | [graphql](./django/app/core/api/graphql) | [tests](./django/app/tests/api/graphql) |
| 7. Web Feeds | [WEB-FEEDS.md](./django/docs/WEB-FEEDS.md) | [atom](./django/app/core/api/atom) | [enricher](./django/app/enricher), [exercise](./django/docs/solutions/web-feeds-exercise.md) |
| 8. gRPC | [README.md](./grpc/README.md) | [echo](./grpc/src/echo), [enricher](./grpc/src/enricher) | [echo.proto](./grpc/src/echo/echo/proto/echo/v1/echo.proto), [enricher.proto](./grpc/src/enricher/enricher/proto/enricher/v1/enricher.proto) |
| 9. Webhooks | [WEBHOOKS.md](./django/docs/WEBHOOKS.md) | [webhook](./django/app/core/api/webhook) | [specs](./django/docs/api/webhook), [exercise](./django/docs/solutions/callbacks-exercise.md) |
| 10. WebSocket | [WEBSOCKET.md](./django/docs/WEBSOCKET.md) | [websocket](./django/app/core/api/websocket/v1), [eventsource](./django/app/core/api/eventsource/v1) | [AsyncAPI spec](./django/docs/api/websocket), [exercise](./django/docs/solutions/websocket-exercise.md) |
| 11. Messaging | [README.md](./rabbitmq/README.md) | [six labs](./rabbitmq) | |

Shared by chapters 5, 6, 7, 9 and 10:

- [models](./django/app/core/models): the data model, database queries and seeding
- [urls.py](./django/app/config/urls.py): all the endpoints
- [base.py](./django/app/config/base.py) and [constants.py](./django/app/config/constants.py): the configuration
- [fixtures](./django/app/assets/db/fixtures): data of six cities, their forecasts and history
- [APP-DESIGN.asciidoc](./django/docs/APP-DESIGN.asciidoc): how the parts fit together

This code is for reading, not for running: the Docker setup of the Django and gRPC labs is removed, so the
`docker compose` commands in their guides don't work. The RabbitMQ labs keep theirs, as chapter 11 needs a broker.
