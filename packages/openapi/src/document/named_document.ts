import { securityLeftOut } from '../diagnostics/operation.ts'
import { isIncluded } from '../routes/name_filter.ts'
import type { Diagnostic, DocumentDefinition, OpenApiDocument, OpenApiOperation } from '../types.ts'
import type { AnalyzedDocument } from './document.ts'
import { errorCodes } from './error_codes.ts'

// Component names hold no character JSON escapes, see `componentName()`.
const COMPONENT_REF = /"\$ref":"#\/components\/(schemas|responses)\/([^"]+)"/g

type Reached = Record<'schemas' | 'responses', Set<string>>

/**
 * The components the JSON `text` references, and those they reference in turn.
 */
function reach(
  text: string,
  components: AnalyzedDocument['components'],
  reached: Reached = { schemas: new Set(), responses: new Set() },
): Reached {
  for (const [, kind, name] of text.matchAll(COMPONENT_REF)) {
    // SAFETY: the pattern only captures these two kinds, and a name.
    const key = kind as keyof Reached

    if (reached[key].has(name!)) continue

    reached[key].add(name!)
    reach(JSON.stringify(components[key]?.[name!] ?? {}), components, reached)
  }

  return reached
}

function picked<Value>(all: Record<string, Value>, names: Set<string>) {
  return Object.fromEntries(Object.entries(all).filter(([name]) => names.has(name)))
}

/**
 * The document `definition` describes, cut from what the analysis of every document gave:
 * `routes` holds the route name of each of its operations, by `<method> <path>`. It keeps the
 * components its operations and webhooks reach, and with `pruneTags` the tags they use.
 */
export function documentFor(
  analyzed: AnalyzedDocument,
  name: string,
  { document: config, security, webhooks: webhookFilter = {} }: DocumentDefinition,
  routes: Map<string, string>,
  pruneTags: boolean,
  diagnostics: Diagnostic[],
): OpenApiDocument {
  const paths: OpenApiDocument['paths'] = {}
  const leftOut = new Set<string>()

  for (const [path, methods] of Object.entries(analyzed.paths)) {
    const kept = Object.entries(methods).flatMap(([method, operation]) => {
      const route = routes.get(`${method} ${path}`)

      if (!route || !operation) return []

      if (!security || !operation.security?.length) return [[method, operation] as const]

      const requirements = operation.security.filter(requirement =>
        Object.keys(requirement).every(scheme => security.only.includes(scheme)),
      )

      if (requirements.length) return [[method, { ...operation, security: requirements }] as const]

      if (!leftOut.has(route)) diagnostics.push(securityLeftOut(route, name, security.only))

      leftOut.add(route)

      return []
    })

    if (kept.length) paths[path] = Object.fromEntries(kept)
  }

  const webhooks =
    analyzed.webhooks &&
    Object.fromEntries(
      Object.entries(analyzed.webhooks).filter(([webhook]) => isIncluded(webhook, webhookFilter)),
    )

  const reached = reach(JSON.stringify([paths, webhooks]), analyzed.components)
  const schemas = picked(analyzed.components.schemas, reached.schemas)
  const responses = picked(analyzed.components.responses ?? {}, reached.responses)

  const document: OpenApiDocument = {
    openapi: '3.1.0',
    info: config.info,
    paths,
    ...(webhooks && { webhooks }),
    components: {
      schemas,
      ...(Object.keys(responses).length > 0 && { responses }),
      securitySchemes: security
        ? picked(analyzed.components.securitySchemes, new Set(security.only))
        : analyzed.components.securitySchemes,
    },
  }

  const codes = errorCodes(document)

  if (codes.length && !('ErrorCode' in schemas))
    document.components.schemas = { ...schemas, ErrorCode: { type: 'string', enum: codes } }

  if (config.servers.length) document.servers = config.servers

  const operations: OpenApiOperation[] = [
    ...Object.values(paths).flatMap(methods => Object.values(methods)),
    ...Object.values(webhooks ?? {}).map(({ post }) => post),
  ]

  const used = new Set(operations.flatMap(operation => operation.tags ?? []))
  const tags = pruneTags ? config.tags.filter(tag => used.has(tag.name)) : config.tags

  if (tags.length) document.tags = tags

  return document
}
