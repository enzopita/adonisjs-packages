import type {
  DocumentDefinition,
  ErrorsConfig,
  NameFilter,
  OpenApiConfig,
  OpenApiUserConfig,
  WebhooksConfig,
} from './types.ts'

// Where each 0.x key went, so a config that still sets one fails with the fix.
const MOVED = {
  info: 'document.info',
  servers: 'document.servers',
  tags: 'document.tags',
  securitySchemes: 'security.schemes',
  middlewareSecurity: 'security.middleware',
  errorResponse: 'errors.body',
} satisfies Record<string, string>

/**
 * Generic over `errors` so the type of the config keeps each exception the entries name: the
 * generator reads it to match the `instanceof` branches of the exception handler. Generic over
 * `webhooks` for the same reason: the generator reads the bodies from it.
 */
export function defineConfig<
  const Errors extends ErrorsConfig = {},
  Webhooks extends WebhooksConfig = never,
>(
  config: OpenApiUserConfig<Errors, Webhooks> = {},
): Omit<OpenApiConfig, 'webhooks'> & { errors: Errors; webhooks?: Webhooks } {
  checkFilter('routes', config.routes)

  // A JavaScript config, or one typed loosely, would otherwise lose the option without a sign.
  const moved = Object.entries(MOVED).filter(([key]) => key in config)

  if (moved.length) {
    const fixes = moved.map(([key, path]) => `"${key}" is now "${path}"`).join(', ')

    throw new Error(`openapi: the config groups its keys since 1.0: ${fixes}`)
  }

  const { document, security, documents, ...rest } = config
  const shared = { info: { title: 'API', version: '1.0.0' }, servers: [], tags: [], ...document }

  return {
    output: 'openapi.json',
    routes: {},
    strict: false,
    rules: {},
    // SAFETY: `Errors` defaults to `{}`, the only value a config without `errors` can have.
    errors: {} as Errors,
    ...rest,
    document: shared,
    security: { schemes: {}, middleware: {}, ...security },
    ...(documents && { documents: namedDocuments(config, shared) }),
  }
}

function checkFilter(key: string, filter: NameFilter | undefined) {
  if (filter?.only && filter.except)
    throw new Error(`openapi: use either "${key}.only" or "${key}.except", not both`)
}

function namedDocuments(
  { documents = {}, ...config }: OpenApiUserConfig,
  shared: DocumentDefinition['document'],
) {
  // Each document has its own: a top-level one would be ignored without a sign.
  for (const key of ['output', 'routes'] as const)
    if (key in config)
      throw new Error(`openapi: with "documents", set "${key}" in each document instead`)

  const entries = Object.entries(documents)

  if (!entries.length) throw new Error('openapi: "documents" needs at least one document')

  const outputs = new Map<string, string>()

  return Object.fromEntries(
    entries.map(([name, { output, document, routes = {}, ...rest }]) => {
      checkFilter(`documents.${name}.routes`, routes)
      checkFilter(`documents.${name}.webhooks`, rest.webhooks)

      const first = outputs.get(output)

      if (first)
        throw new Error(`openapi: the documents ${first} and ${name} both write to "${output}"`)

      outputs.set(output, name)

      const definition: DocumentDefinition = {
        ...rest,
        output,
        routes,
        document: { ...shared, ...document },
      }

      return [name, definition]
    }),
  )
}

/**
 * The documents of the config by name: those of `documents`, else the one the top-level `output`,
 * `document` and `routes` describe, named `default`.
 */
export function documentsOf({
  documents,
  output,
  document,
  routes,
}: OpenApiConfig): Record<string, DocumentDefinition> {
  return documents ?? { default: { output, document, routes } }
}

/**
 * The `webhooks` of `defineConfig()`. `Bodies` is an exported type of the app with a key per
 * webhook and the body POSTed as its value, and `examples` holds an example body per webhook.
 */
export function defineWebhooks<Bodies extends object = never>(
  config: { examples?: WebhooksConfig<NoInfer<Bodies>>['examples'] } = {},
): WebhooksConfig<Bodies> {
  return config
}
