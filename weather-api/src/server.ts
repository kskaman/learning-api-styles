import { createServer as createHttpServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { generate } from 'selfsigned'
import { app } from './app'
import { IS_PRODUCTION, PORT, TLS } from './config'

/**
 * TLS encrypts the traffic, so nobody on the way can read passwords and tokens.
 * Browsers warn about this certificate, because we signed it ourselves. In production,
 * use one from a certificate authority, such as Let's Encrypt.
 */
async function createTlsServer() {
  const { private: key, cert } = await generate([{ name: 'commonName', value: 'localhost' }])
  return createHttpsServer({ key, cert }, app)
}

const server = TLS ? await createTlsServer() : createHttpServer(app)

server.listen(PORT, () => {
  const url = `${TLS ? 'https' : 'http'}://localhost:${PORT}`
  console.log(`REST     ${url}/api/docs/v1\nGraphQL  ${url}/${IS_PRODUCTION ? 'graphql' : 'graphiql'}`)
})
