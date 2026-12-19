# Weather API

Our own version of the Weather Forecast Service from *Learning API Styles*, in TypeScript and Express.
So far it covers chapter 5, REST.

## Run it

```bash
npm install
npm run dev
```

- API: http://localhost:3000/api/cities
- Documentation to try it out (Swagger UI): http://localhost:3000/api/docs/v1

`npm run dev:tls` does the same with HTTPS. The browser warns about the certificate, because it is self-signed.

There are two users: `admin` with the password `admin`, and `user` with the password `user`, who isn't an admin.
The data is kept in memory, so restarting the server brings the original cities back.

## How it fits together

![The path of a request: client, version check, authentication, rate limit, then the cache or the admin check, the controller, the service and the cities](docs/diagrams/architecture.svg)

Reading the list of cities, with and without the cache:

![Sequence: the first request runs the controller and stores the response, the second one is answered from the cache](docs/diagrams/list-cities.svg)

Logging in and creating a city:

![Sequence: the client obtains tokens, sends the access token to create a city, and later refreshes it](docs/diagrams/create-city.svg)

## Where to find each topic of chapter 5

| Topic | Code |
|---|---|
| Endpoints | [city.routes.ts](src/routes/city.routes.ts), [auth.routes.ts](src/routes/auth.routes.ts) |
| Order of the middleware | [app.ts](src/app.ts) |
| Versioning, `?version=v1` | [apiVersion.ts](src/middleware/apiVersion.ts) |
| Create, read, update, delete | [city.controller.ts](src/controllers/city.controller.ts), [city.service.ts](src/services/city.service.ts) |
| Validation, search, sorting | [city.validation.ts](src/validation/city.validation.ts) |
| Partial responses, `?fields=name` | [city.serializer.ts](src/serializers/city.serializer.ts) |
| Rate limiting | [rateLimit.ts](src/middleware/rateLimit.ts) |
| Caching | [cache.ts](src/middleware/cache.ts) |
| JSON Web Tokens | [auth.service.ts](src/services/auth.service.ts), [auth.ts](src/middleware/auth.ts) |
| TLS | [server.ts](src/server.ts) |
| OpenAPI | [openapi.yaml](docs/openapi.yaml), [docs.routes.ts](src/routes/docs.routes.ts) |
| Errors and status codes | [errors.ts](src/middleware/errors.ts) |
