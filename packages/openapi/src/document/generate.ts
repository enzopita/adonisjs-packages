import { fileURLToPath } from 'node:url'
import type { ApplicationService } from '@adonisjs/core/types'
import type { Router } from '@adonisjs/core/http'
import { namedErrors } from '../analysis/errors/named_errors.ts'
import { documentsOf } from '../define_config.ts'
import { locateFunctions, parsedScripts } from '../routes/function_location.ts'
import { isIncluded } from '../routes/name_filter.ts'
import type { Diagnostic, GeneratedDocument, OpenApiConfig } from '../types.ts'
import { programCache } from '../program/program_cache.ts'
import type { WorkerInput } from './document_request.ts'
import { startRunner } from './document_runner.ts'
import { documentFor } from './named_document.ts'
import { operationIdFor } from './operation_id.ts'
import { validatorSchemas } from './validator_schemas.ts'
import { wireWebhooks } from './webhook_examples.ts'

/**
 * Starts parsing the app's program off the main thread, which reads the documents' types once the
 * app it was started for gives its routes to `generate()`. Every document of the config is cut
 * from one analysis of the routes of all of them. Starting it before the app boots lets
 * the TypeScript compiler parse the app's sources while the app boots; the program cache, when it
 * holds the files of an earlier run, spares most of that parse.
 */
export function prepareDocument(appRoot: string) {
  const cache = programCache(appRoot)
  const runner = startRunner(appRoot, cache)

  return {
    /**
     * Ends the parse without a document, for a run that fails before it asks for one.
     */
    stop: () => runner.stop(),
    async generate(
      app: ApplicationService,
      router: Router,
      config: OpenApiConfig,
    ): Promise<GeneratedDocument> {
      try {
        const diagnostics: Diagnostic[] = []
        const definitions = Object.entries(documentsOf(config))

        const documentsOfRoute = (name: string) =>
          definitions.filter(([, definition]) => isIncluded(name, definition.routes))

        const { collectRoutes } = await import('../routes/collect_routes.ts')

        const routes = await collectRoutes(
          appRoot,
          router,
          name => documentsOfRoute(name).length > 0,
          diagnostics,
        )

        const vine = await validatorSchemas(app, routes, diagnostics)

        const unique = [
          ...new Set(routes.flatMap(route => route.inlineMiddleware.map(({ fn }) => fn))),
        ]

        const scripts = unique.length ? parsedScripts() : undefined

        // Each function alone, for the worker to tell the failures of those it looks up.
        const located = unique.map(fn => {
          const { found, failures } = locateFunctions([fn], scripts)

          return { location: found.get(fn), failures }
        })

        // In the order the document reads them, for an `operationId()` that keeps count.
        const operationIds = new Map(
          [...Map.groupBy(routes, route => route.name).values()]
            .flat()
            .map(route => [
              route,
              route.methods.map(method => operationIdFor(route, method, config.operationId)),
            ]),
        )

        // A tag must be declared in every document the route is in.
        const declaredTags = Object.fromEntries(
          routes.map(({ name }) => {
            const [first = [], ...others] = documentsOfRoute(name).map(([, { document }]) =>
              document.tags.map(tag => tag.name),
            )

            return [name, first.filter(tag => others.every(tags => tags.includes(tag)))]
          }),
        )

        const { security, rules, errors, webhooks } = config

        const input: WorkerInput = {
          appRoot,
          configFile: app.configPath('openapi.ts'),
          routes: routes.map(route => ({
            ...route,
            inlineMiddleware: route.inlineMiddleware.map(({ fn, ...entry }) => ({
              ...entry,
              fn: unique.indexOf(fn),
            })),
          })),
          operationIds: routes.map(route => operationIds.get(route)!),
          declaredTags,
          config: {
            security,
            rules,
            errors: namedErrors(errors),
            ...(webhooks && { webhooks: wireWebhooks(webhooks, diagnostics) }),
          },
          vine,
          diagnostics,
          located,
        }

        runner.ref()
        runner.post(input)

        const { generated, cacheInput } = await runner.answer

        if (cache && cacheInput) cache.rebuild(cacheInput)

        const { document: analyzed, ...rest } = generated

        const documents = Object.fromEntries(
          definitions.map(([name, definition]) => {
            const operations = new Map(
              routes
                .filter(route => isIncluded(route.name, definition.routes))
                .flatMap(route =>
                  route.methods.map(method => [`${method} ${route.path}`, route.name] as const),
                ),
            )

            const document = documentFor(
              analyzed,
              name,
              definition,
              operations,
              Boolean(config.documents),
              rest.diagnostics,
            )

            return [name, document]
          }),
        )

        return { ...rest, document: Object.values(documents)[0]!, documents }
      } finally {
        await runner.stop()
      }
    },
  }
}

export async function generateDocument(
  app: ApplicationService,
  router: Router,
  config: OpenApiConfig,
): Promise<GeneratedDocument> {
  return prepareDocument(fileURLToPath(app.appRoot)).generate(app, router, config)
}
