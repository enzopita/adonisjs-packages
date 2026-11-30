export type RouteMatcher = string | RegExp | ((routeName: string) => boolean)

export type SecurityScheme =
  | { type: 'http'; scheme: 'bearer' | 'basic'; bearerFormat?: string; description?: string }
  | { type: 'apiKey'; name: string; in: 'header' | 'query' | 'cookie'; description?: string }

export interface DocumentInfo {
  title: string
  version: string
  summary?: string
  description?: string
  termsOfService?: string
  contact?: { name?: string; url?: string; email?: string }
  license?: { name: string; url?: string; identifier?: string }
}

export interface DocumentConfig {
  info: DocumentInfo
  servers: { url: string; description?: string }[]
  /**
   * Written as the document's top-level `tags`, to describe and order the tags operations use.
   */
  tags: { name: string; description?: string }[]
}

/**
 * A key of `schemes`, or several any one of which lets the request through. In the object form,
 * the keys in `notWith` make the scheme unnecessary, such as a tenant header an API key already
 * implies, and the scheme is valid only with one of the keys in `onlyWith`, such as an API key
 * accepted only on the routes that also read the tenant header.
 */
export type MiddlewareSecurity = SchemeEntry | SchemeEntry[]

type SchemeEntry = string | { scheme: string; notWith?: string[]; onlyWith?: string[] }

export interface SecurityConfig {
  schemes: Record<string, SecurityScheme>
  /**
   * Maps a named middleware (as in `middleware.auth()`) to the schemes it accepts.
   */
  middleware: Record<string, MiddlewareSecurity>
}

/**
 * Same filters as Tuyau's `generateRegistry({ routes })`. Only one of them can be set.
 */
export interface NameFilter {
  only?: RouteMatcher[]
  except?: RouteMatcher[]
}

/**
 * One of the `documents` of the config, generated from the same analysis as the others.
 */
export interface DocumentDefinition {
  /**
   * Where the document is written, relative to the app root. Each document has its own.
   */
  output: string
  document: DocumentConfig
  routes: NameFilter
  /**
   * Keeps the security requirements whose schemes are all in `only`, and these schemes in
   * `components.securitySchemes`. An operation left with no requirement is left out.
   */
  security?: { only: string[] }
  /**
   * The webhooks of the document, by name, with the matchers of `routes`. Defaults to all.
   */
  webhooks?: NameFilter
}

export interface OpenApiConfig {
  /**
   * Where the document is written, relative to the app root.
   */
  output: string
  document: DocumentConfig
  routes: NameFilter
  /**
   * Several documents from one analysis, by name, in place of `output`, `document` and `routes`.
   */
  documents?: Record<string, DocumentDefinition>
  security: SecurityConfig
  errors: ErrorsConfig
  /**
   * Makes every warning an error, so `openapi:generate` and `openapi:check` fail on it. The
   * `--strict` and `--no-strict` flags of both commands override it.
   */
  strict: boolean
  rules: RulesConfig
  /**
   * Replaces the `operationId` of every operation. Called once per method of each documented path
   * (`name` is the route name, `path` the OpenAPI path), and must return a unique id.
   */
  operationId?: (route: { name: string; method: string; path: string }) => string
  webhooks?: WebhooksConfig
}

/**
 * The webhooks the app sends, written as the document's top-level `webhooks`. Built by
 * `defineWebhooks<Bodies>()`, whose `Bodies` has a key per webhook and the body POSTed as its value.
 */
export interface WebhooksConfig<Bodies extends object = object> {
  /**
   * An example body per webhook, sent through `JSON.stringify` as the app would send it.
   */
  examples?: { [Key in keyof Bodies]?: Bodies[Key] }
  /**
   * Never set: the generator reads `Bodies` from the type of the config.
   */
  bodies?: Bodies
}

/**
 * Style rules each operation is checked against. A rule left out is not checked.
 */
export interface RulesConfig {
  /**
   * The longest summary, in characters, without a warning.
   */
  summaryMaxLength?: number
  /**
   * `true` warns about a summary that does not end with a period, `false` about one that does.
   */
  summaryTrailingPeriod?: boolean
}

/**
 * What `defineConfig()` takes: every key is optional, and `document` and `security` merge their
 * keys over the defaults.
 */
export type OpenApiUserConfig<
  Errors extends ErrorsConfig = ErrorsConfig,
  Webhooks extends WebhooksConfig = WebhooksConfig,
> = Partial<Omit<OpenApiConfig, 'document' | 'security' | 'errors' | 'webhooks' | 'documents'>> & {
  /**
   * With `documents`, the keys each document's own `document` merges over.
   */
  document?: Partial<DocumentConfig>
  security?: Partial<SecurityConfig>
  errors?: Errors
  webhooks?: Webhooks
  documents?: Record<string, DocumentUserDefinition>
}

/**
 * What a document of `defineConfig({ documents })` takes: `output` is required, `routes`
 * defaults to every route, and `document` merges over the top-level one.
 */
export type DocumentUserDefinition = Partial<Omit<DocumentDefinition, 'output' | 'document'>> & {
  output: string
  document?: Partial<DocumentConfig>
}

/**
 * An exception class, or a constant holding one such as the `E_ROW_NOT_FOUND` of `@adonisjs/lucid`.
 */
export interface ExceptionClass {
  new (...args: never[]): Error & { status?: number }
  status?: number
}

export interface ErrorsConfig {
  /**
   * The body of an error the exception handler renders with no branch of its own, as a type
   * expression such as `import('#types/api').ApiError`. Defaults to what the handler sends.
   */
  body?: string
  /**
   * The exception a call throws inside a package, by the method that throws it: `findOrFail`
   * matches any call of that method, `bouncer.authorize` a call on `bouncer`, also through
   * `bouncer.with(Policy)`. A call that throws several exceptions takes an array of classes, each
   * documented with its own response. A key replaces the preset of a first-party package with that
   * key, and `false` turns it off.
   */
  throwers?: Record<string, ExceptionClass | readonly ExceptionClass[] | false>
  /**
   * The exception a middleware throws inside a package, by its name as `node ace list:routes`
   * shows it, such as `auth` or the `globalThrottle` of `limiter.define('global')`, or by its
   * kernel specifier. `limiter.define` replaces the preset for every throttle, and `false` turns a
   * preset off.
   */
  middleware?: Record<string, ExceptionClass | readonly ExceptionClass[] | false>
}
