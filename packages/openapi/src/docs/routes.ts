import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { basename } from 'node:path/posix'
import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'
import { createError } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'
import { defineConfig, documentsOf } from '../define_config.ts'
import type { DocsOptions, OpenApiConfig, OpenApiDocument } from '../types.ts'
import { renderPage } from './ui.ts'

const E_OPENAPI_DOCUMENT_MISSING = createError<[string]>(
  'Cannot find the OpenAPI document at "%s". Run "node ace openapi:generate", or register the "@enzopita/adonisjs-openapi/build_hook" build hook so "node ace build" writes it',
  'E_OPENAPI_DOCUMENT_MISSING',
  500,
)

function openapiConfig() {
  return app.config.get<OpenApiConfig | undefined>('openapi') ?? defineConfig()
}

/**
 * The name of the document the routes serve: `document`, else the first of the config.
 */
function documentName(document: string | undefined) {
  const names = Object.keys(documentsOf(openapiConfig()))

  if (document === undefined) return names[0]!

  if (!names.includes(document))
    throw new Error(`openapi: no document is named ${document}, the config has ${names.join(', ')}`)

  return document
}

function definitionOf(name: string) {
  return documentsOf(openapiConfig())[name]!
}

/**
 * The page is served at `<prefix>` and the document at `<prefix>/openapi.json`, so the
 * document URL only depends on the last segment of the URL the page was requested with.
 */
function documentUrl(pagePath: string) {
  return pagePath.endsWith('/') ? 'openapi.json' : `${basename(pagePath)}/openapi.json`
}

/**
 * Shield sets the nonce when CSP is enabled. This package does not depend on Shield, so its type is not augmented here.
 */
function cspNonce(response: HttpContext['response']) {
  return 'nonce' in response ? String(response.nonce) : undefined
}

async function generateLive(name: string) {
  // Loaded on demand: it pulls in the assembler, a dev dependency that a production install leaves out.
  const { generateDocument } = await import('../document/generate.ts')
  const { documents } = await generateDocument(app, router, openapiConfig())

  return documents[name]!
}

async function readGenerated(name: string): Promise<OpenApiDocument> {
  const path = resolve(app.makePath(), definitionOf(name).output)

  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      throw new E_OPENAPI_DOCUMENT_MISSING([app.relativePath(path)], { cause: error })
    }

    throw error
  }
}

function documentSource(options: DocsOptions, name: string): () => Promise<OpenApiDocument> {
  const source = options.source ?? (app.inProduction ? 'file' : 'live')

  if (source === 'live') return () => generateLive(name)

  if (!app.inProduction) return () => readGenerated(name)

  let cached: OpenApiDocument | undefined

  return async () => (cached ??= await readGenerated(name))
}

/**
 * Registers the docs page and the document it renders, as closure routes so the
 * generator leaves them out of the document.
 */
export function openapiRoutes(options: DocsOptions = {}) {
  const name = documentName(options.document)
  const loadDocument = documentSource(options, name)

  return router
    .group(() => {
      router
        .get('/', ({ request, response }) => {
          const page = renderPage(options, {
            title: options.title ?? definitionOf(name).document.info.title,
            documentUrl: documentUrl(request.url()),
            nonce: cspNonce(response),
          })

          response.header('content-type', 'text/html; charset=utf-8')

          return page
        })
        .as('openapi.ui')

      router
        .get('/openapi.json', async ctx => {
          const document = await loadDocument()

          // A copy, so a transform that edits the document in place cannot leak into the cached one.
          return options.transform ? options.transform(structuredClone(document), ctx) : document
        })
        .as('openapi.document')
    })
    .prefix(options.prefix ?? '/docs')
}
