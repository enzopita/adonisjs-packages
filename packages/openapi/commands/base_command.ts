import { enableCompileCache } from 'node:module'
import { fileURLToPath } from 'node:url'
import { BaseCommand, flags } from '@adonisjs/core/ace'
import { defineConfig, documentsOf } from '../src/define_config.ts'
import type { Diagnostic, OpenApiConfig } from '../src/types.ts'

/**
 * Generates the document the way `node ace codegen` reads the app: assembled like the web
 * environment, but never ready, so no long-running side effect starts.
 */
export abstract class OpenApiCommand extends BaseCommand {
  @flags.boolean({
    description: 'Fail on warnings too. Overrides "strict" in config/openapi.ts',
    showNegatedVariantInHelp: true,
  })
  declare strict?: boolean

  @flags.string({
    description: 'Only the document of this name, from "documents" in config/openapi.ts',
  })
  declare document?: string

  /**
   * `strict` makes every warning an error here only: `generateDocument()` keeps the severity of each.
   */
  protected async generate(options: { strict?: boolean } = {}) {
    // Every run loads the same app and the 9 MB TypeScript compiler: V8 compiles them once.
    enableCompileCache()

    // Loaded on run: it pulls in the assembler and starts the TypeScript compiler, which every
    // other ace command would pay for. Started before the app boots, which it parses alongside.
    const { prepareDocument } = await import('../src/document/generate.ts')
    const document = prepareDocument(fileURLToPath(this.app.appRoot))

    this.app.setEnvironment('web')
    this.app.setMode('warmup')
    await this.app.boot()
    await this.app.warmUp()

    const router = await this.app.container.make('router')
    router.commit()

    const config = this.app.config.get<OpenApiConfig | undefined>('openapi') ?? defineConfig()
    const definitions = Object.entries(documentsOf(config))

    const selected = definitions.filter(
      ([name]) => this.document === undefined || name === this.document,
    )

    if (!selected.length) {
      // The parse started before the app booted would hold the process open.
      await document.stop()

      throw new Error(
        `openapi: no document is named ${this.document}, the config has ${definitions.map(([name]) => name).join(', ')}`,
      )
    }

    const generated = await document.generate(this.app, router, config)
    const strict = options.strict ?? this.strict ?? config.strict

    const diagnostics = strict
      ? generated.diagnostics.map(diagnostic => ({ ...diagnostic, severity: 'error' as const }))
      : generated.diagnostics

    for (const diagnostic of diagnostics) this.#report(diagnostic)

    const failed = diagnostics.some(({ severity }) => severity === 'error')

    if (failed) this.exitCode = 1

    // The relative `output` of each selected document, and the document to write there.
    const outputs = selected.map(([name, { output }]) => ({
      output,
      document: generated.documents[name]!,
    }))

    return { ...generated, diagnostics, config, outputs, failed }
  }

  #report({ code, severity, route, message, fix, location }: Diagnostic) {
    const where = location ? ` (${location.file}:${location.line})` : ''
    const text = `${code} ${route ? `${route}: ` : ''}${message}${fix ? `: ${fix}` : ''}${where}`

    if (severity === 'error') this.logger.error(text)
    else this.logger.warning(text)
  }
}
