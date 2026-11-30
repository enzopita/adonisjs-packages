# @enzopita/adonisjs-openapi

## 1.6.0

### Minor Changes

- [#106](https://github.com/enzopita/adonisjs-packages/pull/106) [`8d122ab`](https://github.com/enzopita/adonisjs-packages/commit/8d122aba0c809e4f14cfc7388d0c847129725cc5) Thanks [@enzopita](https://github.com/enzopita)! - Generate several documents from one config, such as a public one for the customers who integrate with an API key and an internal one for the team. `documents` names them, each with its own `output`, `document` (merged over the top-level one), `routes`, `security.only` and `webhooks` filter, and every document is cut from one analysis of the app. Each document keeps only the components its operations and webhooks reach and the tags they use, and `security: { only: ['apiKey'] }` drops the requirements that hold another scheme, leaving out an operation with none left (`OA-D001`). `openapi:generate` and `openapi:check` handle every document, or the one `--document=<name>` names, the build hook ships every `output`, and `openapiRoutes({ document: 'public' })` serves one of them. `generateDocument()` also returns `documents`, by name. A page registered under `.as()`, such as `internal.openapi.ui`, is now left out of the documents like the default one. A config without `documents` generates the same document as before.

## 1.5.1

### Patch Changes

- [#99](https://github.com/enzopita/adonisjs-packages/pull/99) [`aabdde0`](https://github.com/enzopita/adonisjs-packages/commit/aabdde01a515e59a1b7a6a9c1b496e00220e19f8) Thanks [@enzopita](https://github.com/enzopita)! - Document an object merged with a `vine.group()` as one complete object per group branch at every depth, not only as the whole body: in a property, in an array's items and in a group branch. `vine.array(vine.object({ text }).merge(group))` used to document its items as Vine's loose `anyOf: [group, object]`, which rejects a valid item holding keys of both and accepts one missing the group's keys.

## 1.5.0

### Minor Changes

- [#96](https://github.com/enzopita/adonisjs-packages/pull/96) [`5a8b2f4`](https://github.com/enzopita/adonisjs-packages/commit/5a8b2f4e721e285c4e4d6ad3ae94db06ec918eab) Thanks [@enzopita](https://github.com/enzopita)! - Let a scheme of `security.middleware` be valid only together with another. `{ scheme, onlyWith }` leaves out every requirement that holds the scheme without any scheme of `onlyWith`, and both `{ scheme, notWith }` and `{ scheme, onlyWith }` can now sit in an array of alternatives: `auth: ['accessToken', { scheme: 'apiKey', onlyWith: ['tenant'] }]` and `tenant: { scheme: 'tenant', notWith: ['apiKey'] }` give a route behind both `[{ "accessToken": [], "tenant": [] }, { "apiKey": [] }]`, and a route behind `auth` alone `[{ "accessToken": [] }]`, where the API key used to be listed too.

## 1.4.0

### Minor Changes

- [#93](https://github.com/enzopita/adonisjs-packages/pull/93) [`4c9b3e0`](https://github.com/enzopita/adonisjs-packages/commit/4c9b3e01e858bf686655798dbe485c0b72ce1cec) Thanks [@enzopita](https://github.com/enzopita)! - Document alternative security requirements. A `security.middleware` entry can map a middleware to an array of schemes, any one of which lets the request through, and each becomes its own Security Requirement Object. An entry `{ scheme, notWith }` leaves its scheme out of the requirements that hold a scheme of `notWith`, such as a tenant header an API key already implies: `auth: ['accessToken', 'apiKey']` and `tenant: { scheme: 'tenant', notWith: ['apiKey'] }` give a route behind both `"security": [{ "accessToken": [], "tenant": [] }, { "apiKey": [] }]`.

### Patch Changes

- [#94](https://github.com/enzopita/adonisjs-packages/pull/94) [`abb60bb`](https://github.com/enzopita/adonisjs-packages/commit/abb60bb41a0879456a1a6c0e7d1afc363b5b437c) Thanks [@enzopita](https://github.com/enzopita)! - Type the path parameters of a validator whose object is merged with a `vine.group` from its `params`, as without a group. They were documented as `{ "type": "string" }`, since the input of such a validator is an `anyOf` with no top-level `params`.

- [#90](https://github.com/enzopita/adonisjs-packages/pull/90) [`4f56ffe`](https://github.com/enzopita/adonisjs-packages/commit/4f56ffe8dcce69371949a0bcba89685161c5806e) Thanks [@enzopita](https://github.com/enzopita)! - Document the body of a validator that merges an object with a `vine.group()`, as an `anyOf` of one complete object per group branch, instead of dropping it.

- [#89](https://github.com/enzopita/adonisjs-packages/pull/89) [`e73a630`](https://github.com/enzopita/adonisjs-packages/commit/e73a630f3f31e6f0136a04b62d057a84d6dcf686) Thanks [@enzopita](https://github.com/enzopita)! - On Windows, stop reading the JavaScript next to a package exception's declaration file a second time when looking for its status, since its `\` path never matched the `/` path TypeScript gives.

## 1.3.0

### Minor Changes

- [#83](https://github.com/enzopita/adonisjs-packages/pull/83) [`5ea7422`](https://github.com/enzopita/adonisjs-packages/commit/5ea74222fa3d918f67ca33bc00347299fccff571) Thanks [@enzopita](https://github.com/enzopita)! - Document the webhooks the app sends in the OpenAPI 3.1 top-level `webhooks` object. `webhooks: defineWebhooks<Bodies>({ examples })` names a type whose keys are the webhook names and whose values are the bodies, and an optional example per webhook, typed by those bodies. Each key becomes a `post` operation with the id `webhook.<key>`, its doc comment as the summary and description, and its body in `components.schemas` as `Webhook.<key>`. `openapi:check` fails when a body type changes. New diagnostics `OA-W001` to `OA-W004` report a config with no bodies type, an example that is not JSON, an example of no webhook and a body emitted as `{}`.

## 1.2.3

### Patch Changes

- [#80](https://github.com/enzopita/adonisjs-packages/pull/80) [`2af87a3`](https://github.com/enzopita/adonisjs-packages/commit/2af87a3d311b0c20a6406b0b3070477c8809eb4e) Thanks [@enzopita](https://github.com/enzopita)! - Generate the document faster, with the same output:

  - `openapi:generate` and `openapi:check` start parsing the app's program on a worker thread before the app boots, so the TypeScript compiler parses the app's sources while the app boots. The document comes out byte for byte the same.
  - Both commands enable the compile cache of Node, so later runs load the app and the 9 MB TypeScript compiler from compiled code.
  - The lookup of a function passed to `.use()`, such as a `limiter.define()` throttle, no longer pays for the TypeScript compiler's source in the inspector.
  - After a run outside CI, a background process saves the parsed program as a V8 startup snapshot in `node_modules/.cache/adonisjs-openapi`. Later runs start from it and parse only the files that changed, which saves about 0.8 s on a small app. A snapshot that fails to build or to start is neither used nor rebuilt for a day. `ADONISJS_OPENAPI_CACHE=false` turns it off, and an absolute path moves it to a folder that several apps can share.
  - The declaration files of the app's dependencies parse without their doc comments, and a file parses them when the document reads one.

## 1.2.2

### Patch Changes

- [#77](https://github.com/enzopita/adonisjs-packages/pull/77) [`68e8e3a`](https://github.com/enzopita/adonisjs-packages/commit/68e8e3a0e9c6c53c33471ecafd6b9102ef206e60) Thanks [@RenanCGarcia](https://github.com/RenanCGarcia)! - Generate and check the document on Windows, where `path` gives `\` separators:

  - `openapi:generate` and `openapi:check` failed with `Cannot read properties of undefined (reading 'statements')`, since the entry file's path never matched the `/` path TypeScript asks the compiler host for.
  - The entry module imported the app's error body and `config/openapi.ts` through a `\` specifier, read as escapes, so every `errors.throwers` and `errors.middleware` entry got `OA-E001`.
  - A function middleware a package creates, such as a `limiter.define()` throttle, got `OA-R003`, since its location kept `\` while the package directory resolved with `/`.

## 1.2.1

### Patch Changes

- [#75](https://github.com/enzopita/adonisjs-packages/pull/75) [`27ef6a1`](https://github.com/enzopita/adonisjs-packages/commit/27ef6a13ef0f5d92829070aef27f4f5df97b42e6) Thanks [@enzopita](https://github.com/enzopita)! - Find a `@throws {Class}` by name when the class extends a generic app class, such as `extends LocalizedException<'E_X'>`. It failed with `OA-T002`.

  Document a package exception the app throws itself, such as `throw new errors.E_ROW_NOT_FOUND(Model)` or bouncer's `E_AUTHORIZATION_FAILURE`, with the status read from the package's JavaScript. It was left out of the document. A vine `E_VALIDATION_ERROR` thrown this way gets the `ValidationError` body the framework renders. A package class with a `handle()` of its own whose body is unknown now gets `OA-E002`, as it does when a preset names it.

## 1.2.0

### Minor Changes

- [#66](https://github.com/enzopita/adonisjs-packages/pull/66) [`a4c566a`](https://github.com/enzopita/adonisjs-packages/commit/a4c566a396537e91bc8407e10138eb7a73470b66) Thanks [@enzopita](https://github.com/enzopita)! - Document the `redirect()` of an `@adonisjs/ally` driver as a `302` with a `Location` header, and give Ally's exceptions the `{ errors: [{ message }] }` body their own `handle()` sends. The README lists what Shield's CSRF guard, form bodies and Ally's `any` fields leave out of the document.

- [#70](https://github.com/enzopita/adonisjs-packages/pull/70) [`9d315de`](https://github.com/enzopita/adonisjs-packages/commit/9d315de9a7661a6b52274995454cadaaf7c3bc99) Thanks [@enzopita](https://github.com/enzopita)! - List a validated request body under one media type for each parser of the app's bodyparser: `application/json`, `application/x-www-form-urlencoded` and `multipart/form-data`, or the parser's first configured type. The media types reference one schema in `components.schemas`. The generator reads the parser types and `allowedMethods` from `config/bodyparser.ts`, and uses the bodyparser defaults for a setting it cannot read. A body with a file field is listed only under the multipart type. On a method missing from `allowedMethods`, the validator fields become query parameters.

- [#68](https://github.com/enzopita/adonisjs-packages/pull/68) [`044edcd`](https://github.com/enzopita/adonisjs-packages/commit/044edcd264c232a0be4f16b24d87d1a608e3aaa9) Thanks [@enzopita](https://github.com/enzopita)! - Document what the installed first-party packages throw without an `errors` entry: the `401` of `@adonisjs/auth` calls, the `400` of `verifyCredentials` and of `ally.user`, the `403` of `bouncer.authorize`, the `404` of Lucid's `findOrFail`, `findByOrFail` and `firstOrFail`, and the `429` of `limiter.consume` and of every throttle `limiter.define()` creates. An `errors` key replaces a preset, `false` turns it off (a `false` key that names no preset gets `OA-E003`), and `--explain` names the package.

- [#71](https://github.com/enzopita/adonisjs-packages/pull/71) [`9c712a7`](https://github.com/enzopita/adonisjs-packages/commit/9c712a7b0f3089783293fc420d80844bcd8fec13) Thanks [@enzopita](https://github.com/enzopita)! - Accept an array of exception classes as an `errors.throwers` or `errors.middleware` value, and document one response per class. The `ally.user` preset now documents the `500` of `E_OAUTH_MISSING_CODE` next to the `400` of `E_OAUTH_STATE_MISMATCH`. An `OA-E001` for an array names the item. The value type accepts a `readonly` array, so `as const` typechecks, and a spread of an array literal or const adds its classes. A spread the generator cannot read gets an `OA-E001` on its own.

  A const that holds the array is followed to its initializer, and an empty array gets `OA-E003`.

### Patch Changes

- [#62](https://github.com/enzopita/adonisjs-packages/pull/62) [`76bc516`](https://github.com/enzopita/adonisjs-packages/commit/76bc516134e84fae8ffdbb47b78eafcc682aa830) Thanks [@enzopita](https://github.com/enzopita)! - `components.schemas.ErrorCode` now lists a literal `code` that an error body reaches through a `$ref` to `components.schemas`, or through nested `oneOf` and `anyOf` entries. It used to read only inline bodies and their top-level `oneOf`.

- [#55](https://github.com/enzopita/adonisjs-packages/pull/55) [`99a010e`](https://github.com/enzopita/adonisjs-packages/commit/99a010e39d798e8b5a36e7a6db6af98891505913) Thanks [@enzopita](https://github.com/enzopita)! - `@exception` is no longer read as `@throws`. It now gets `OA-T008 ... use @throws {Class}`, as the README documents, and no response is documented from it. Under `strict` this warning fails the generation.

- [#64](https://github.com/enzopita/adonisjs-packages/pull/64) [`8d70c87`](https://github.com/enzopita/adonisjs-packages/commit/8d70c87e59f203e95cd54c546664d70769ccb165) Thanks [@enzopita](https://github.com/enzopita)! - Document the `401` that `auth.getUserOrFail()` throws in an app with `@adonisjs/auth`, also on a route without the `auth` middleware.

- [#63](https://github.com/enzopita/adonisjs-packages/pull/63) [`4999f93`](https://github.com/enzopita/adonisjs-packages/commit/4999f9329d7d8f1990eb9e1f8f7f41e3cf982e7d) Thanks [@enzopita](https://github.com/enzopita)! - A failure while locating the functions passed to `.use()` no longer hides its cause. Generation still succeeds, and reports `OA-R005` once with the error message, instead of leaving only `OA-R003` on the functions the lookup could not place. An unreadable source map fails only the functions of its script: the functions of other scripts are still located, and the diagnostic names the first error and how many more there were.

- [#69](https://github.com/enzopita/adonisjs-packages/pull/69) [`ef354d1`](https://github.com/enzopita/adonisjs-packages/commit/ef354d17891ce4310ab1971c6587ca05c3fdd955) Thanks [@enzopita](https://github.com/enzopita)! - `OA-R005` now says what to do: run the app with readable source maps and the inspector available, or register the middleware as a named middleware. Its "and N more" counts distinct errors instead of functions, so one bad source map shared by two functions counts once.

- [#72](https://github.com/enzopita/adonisjs-packages/pull/72) [`c67e1f3`](https://github.com/enzopita/adonisjs-packages/commit/c67e1f3febe0007f45f5137bb09adc5c97ca4967) Thanks [@enzopita](https://github.com/enzopita)! - Document a class written between two unreadable spreads in an `errors` array, such as `P409` in `[P401, ...f(), P409, ...g(), P422]`. It was dropped without a warning. An `OA-E001` for such a class names its index in the source.

## 1.1.0

### Minor Changes

- [#45](https://github.com/enzopita/adonisjs-packages/pull/45) [`f75a2a0`](https://github.com/enzopita/adonisjs-packages/commit/f75a2a07912e67322c534a48c4a712e56455b4e7) Thanks [@enzopita](https://github.com/enzopita)! - Add an `ErrorCode` enum schema with every literal `code` the app's error responses carry.

- [#46](https://github.com/enzopita/adonisjs-packages/pull/46) [`f395b9c`](https://github.com/enzopita/adonisjs-packages/commit/f395b9cc7fb82c57dfc2511c74d2be2b7532dea3) Thanks [@enzopita](https://github.com/enzopita)! - An `error instanceof A && …` branch of the exception handler now adds its body to the responses of `A`, which still goes on to the next step, instead of joining the generic error body. `errors.throwers` keys now also match calls in the `handle()` of the route's middleware, and the response names that middleware as its source.

- [#51](https://github.com/enzopita/adonisjs-packages/pull/51) [`2d01ae2`](https://github.com/enzopita/adonisjs-packages/commit/2d01ae22e8f01552eee55117feb988fcb067add7) Thanks [@enzopita](https://github.com/enzopita)! - Document the responses of a method or a bound function passed to `.use()`, such as `.use(guard.check)`. The generator finds such a function where V8 says it is declared, through the source map, when no function of the app has its source. `OA-R003` is left for a function neither finds, such as one from a package.

- [#48](https://github.com/enzopita/adonisjs-packages/pull/48) [`b22b6ff`](https://github.com/enzopita/adonisjs-packages/commit/b22b6ffb7d8f9cba32b924c7e365a485aa2d6c75) Thanks [@enzopita](https://github.com/enzopita)! - Read the doc comments of properties: the text becomes `description`, `@example` adds to `examples`, `@default` becomes `default` and `@deprecated` sets `deprecated: true`. `@example {200} name` on an action gives the body of that status an example, read from a `const` holding JSON. A value that cannot be read gets `OA-T009`.

- [#44](https://github.com/enzopita/adonisjs-packages/pull/44) [`bdda613`](https://github.com/enzopita/adonisjs-packages/commit/bdda6132f88962da80bd1fee0ed58e1fed2e9313) Thanks [@enzopita](https://github.com/enzopita)! - Documents the `operationId` rule as stable and adds the `operationId` config function to replace it. Two operations with the same id fail generation with `OA-O001`.

### Patch Changes

- [#47](https://github.com/enzopita/adonisjs-packages/pull/47) [`a458126`](https://github.com/enzopita/adonisjs-packages/commit/a458126b0a3861a5a59a22e0abf38398068ac81e) Thanks [@enzopita](https://github.com/enzopita)! - Stop warning OA-R003 for a middleware passed to `.use()` that an `errors.middleware` key names, such as a `limiter.define()` throttle.

## 1.0.0

### Major Changes

- [#34](https://github.com/enzopita/adonisjs-packages/pull/34) [`6afd4cd`](https://github.com/enzopita/adonisjs-packages/commit/6afd4cdf188caf16267f7b858bfdfabc9e7146ef) Thanks [@enzopita](https://github.com/enzopita)! - 1.0 gives each doc tag form one meaning, takes every error body from a class, and checks the document in CI. The README has a "Migrating from 0.x" guide.

  Breaking changes:

  - The config is grouped by concern: `{ output, document: { info, servers, tags }, routes, security: { schemes, middleware }, errors, strict, rules }`. `defineConfig()` throws on a 0.x key (`info`, `servers`, `tags`, `securitySchemes`, `middlewareSecurity`, `errorResponse`) and names where it went.
  - `@throws {N}`, `@throws {A | B}` and a `@throws` without braces fail generation with `OA-T001`. `@throws {Class}` takes one class, found in scope or by name in `app/**/exceptions/`. A name that no class or several classes have fails with `OA-T002`.
  - `@response {N} reason` only describes a status the generator documents, and fails generation when nothing does (`OA-T003`). `@response {N} {Type} [reason]` declares a status and its body, and fails generation when the type does not resolve (`OA-T007`).
  - A body never comes from a status code. An exception's body is what an `instanceof` branch of the exception handler renders for its class, else the exception's own, else the handler's generic body. Exceptions thrown inside packages are named in `errors.throwers` (by call, such as `bouncer.authorize` or `findOrFail`) and `errors.middleware` (by middleware name, such as `globalThrottle`). `errors.body` replaces `errorResponse`.
  - The `401` of a secured route is the response of `E_UNAUTHORIZED_ACCESS`, so an exception handler branch for it gives its body.
  - An operation without `@tags` has no tags and gets `OA-S001`, instead of a tag from its route name. A tag that `document.tags` does not declare gets `OA-S002`.
  - `output` is the only document path. `openapi:generate --output` and the `file` option of `openapiRoutes()` are removed. The build hook runs `openapi:generate --no-strict`, so a warning never fails a build, and copies `output` into the build. `node ace add` no longer edits `metaFiles`.
  - `generateDocument()` returns `{ document, diagnostics, provenance }`. Each diagnostic has `code`, `severity`, `route`, `message`, `fix` and `location`, instead of a warning string.
  - The first paragraph of the doc comment of an app's middleware or exception class describes the responses it produces, instead of the status text. A response that only comes from such a class is a `$ref` to `components.responses`, named after the class whatever the order of the routes.
  - A VineJS `.nullable()` field is in `required` ([#31](https://github.com/enzopita/adonisjs-packages/issues/31)).
  - A validator field named `query` is a body field, not a set of query parameters: `request.validateUsing()` passes no `query` key ([#20](https://github.com/enzopita/adonisjs-packages/issues/20)).
  - `./types` exports only public types. `RouteOperation` is gone, `GeneratedDocument` and `OpenApiUserConfig` are new, and `OpenApiOperation.tags` is optional.

  Also in 1.0:

  - `strict` and the `--strict` and `--no-strict` flags make every warning an error in `openapi:generate` and `openapi:check`, except with `--explain`. `generateDocument()` keeps the severity of each diagnostic. `rules.summaryMaxLength` and `rules.summaryTrailingPeriod` check summaries (`OA-S003`, `OA-S004`).
  - `openapi:check` reports diagnostics as well as drift, and writes no file, so a git hook can run it.
  - A function passed to a route's `.use()` is read like a named middleware ([#32](https://github.com/enzopita/adonisjs-packages/issues/32)). `OA-R003` reports one the app's sources do not have, such as a method, and `OA-R004` one several functions of the app have.
  - `openapi:generate --explain=<route>` prints where each response comes from.
  - `download()` and `attachment()` get the media type of a literal file extension ([#20](https://github.com/enzopita/adonisjs-packages/issues/20)).

### Minor Changes

- [#29](https://github.com/enzopita/adonisjs-packages/pull/29) [`1aeac99`](https://github.com/enzopita/adonisjs-packages/commit/1aeac99a1356b7f33f8e93b40465b7c9a371714d) Thanks [@enzopita](https://github.com/enzopita)! - `generateDocument()` returns `diagnostics` (`code`, `severity`, `route`, `message`, `fix`, `location`) instead of `warnings: string[]`, and `provenance`, which records where each response of each route comes from. `openapi:generate --explain=<route>` prints that provenance, and the new `openapi:check` command fails when the committed document is out of date. The generated document is unchanged.

### Patch Changes

- [#29](https://github.com/enzopita/adonisjs-packages/pull/29) [`1aeac99`](https://github.com/enzopita/adonisjs-packages/commit/1aeac99a1356b7f33f8e93b40465b7c9a371714d) Thanks [@enzopita](https://github.com/enzopita)! - An absolute `output` is written as given, instead of below the app root ([#27](https://github.com/enzopita/adonisjs-packages/issues/27)).

## 0.4.2

### Patch Changes

- [#25](https://github.com/enzopita/adonisjs-packages/pull/25) [`7783769`](https://github.com/enzopita/adonisjs-packages/commit/778376986b8af029da885ca9d1abb68217a0da84) Thanks [@enzopita](https://github.com/enzopita)! - A numeric `@throws {status}` adds the exception handler's body only when the action sends no body of its own for that status. In 0.4.1 it also added that body next to an exception the action throws, such as a `409` with its own body, which documented bodies the route never sends.

## 0.4.1

### Patch Changes

- [#23](https://github.com/enzopita/adonisjs-packages/pull/23) [`7845c56`](https://github.com/enzopita/adonisjs-packages/commit/7845c56a51c5746196b3c6d7861f1bada5334769) Thanks [@enzopita](https://github.com/enzopita)! - A numeric `@throws {403}` on a status that a route middleware also answers now adds the body the exception handler renders for that status to the `oneOf`, instead of keeping only the middleware bodies.

## 0.4.0

### Minor Changes

- [#18](https://github.com/enzopita/adonisjs-packages/pull/18) [`8ecacaf`](https://github.com/enzopita/adonisjs-packages/commit/8ecacaffba383370812cda4e5dfb3cbdbd06959e) Thanks [@enzopita](https://github.com/enzopita)! - Document error bodies and resolve `@throws` classes without importing them:

  - Every error status without a body of its own, such as `@throws {404}` or the `401` of a secured route, gets the body the app's exception handler sends, as the `Error` schema. `errorResponse` in the config overrides it.
  - A route middleware that answers with a status, such as `response.badRequest(body)` in a tenant middleware, documents that response.
  - `@throws {import('#exceptions/x').default}` and `@requestBody {import('#types/x').Name}` resolve a type without an import in the controller.
  - A `@throws` reason that wraps lines is joined into one line, the reasons of several tags on one status code are joined, and identical bodies in a `oneOf` appear once.

  Document responses, schemas and parameters as the app sends them:

  - Branches that answer with the same status code are merged into a `oneOf`. `return null` is a `204`, `response.redirect()` a `302` with a `Location` header, and `response.json()` keeps the status set before it.
  - The handler's own response calls are read: `send()` or a helper without `return`, `abort()`, `abortIf()`, `abortUnless()`, `download()`, `attachment()` and `stream()`, and the headers it sets with a literal name. A string body is `text/plain`, or the literal `content-type` the handler sets.
  - An exception thrown with `throw new X()` in a handler or a middleware documents its response. The `401` of a secured route gets the body of `E_UNAUTHORIZED_ACCESS`.
  - A handler that only answers with errors no longer gets a `200`.
  - A Lucid model becomes `{}` with a warning. `Map` and `Set` are empty objects, `bigint` is a string, and properties typed `undefined` or keyed by a symbol are left out.
  - An object query parameter uses `style: deepObject`, an optional path parameter documents both paths, and each method of a route reads its own input.
  - A `HEAD`-only route is left out, and a skipped closure route logs a warning.

## 0.3.0

### Minor Changes

- [#14](https://github.com/enzopita/adonisjs-packages/pull/14) [`c6e7d5f`](https://github.com/enzopita/adonisjs-packages/commit/c6e7d5f58f2a25d702f9ac0e559f502ed5703ac3) Thanks [@enzopita](https://github.com/enzopita)! - Document an exception's response with `@throws {ExceptionClass}`, which reads the class's `static status` and the return type of its `toResponse()` method, and a request body read without a validator with `@requestBody {TypeName}`. A status code with several bodies, such as an exception's `422` on a validated route, is a `oneOf` of them. A union, `@throws {AException | BException}`, documents each class under its own status code. When the class has no literal `static status` or no `toResponse()`, the status and body come from what its `handle()` answers with: a response helper such as `response.conflict(body)`, or `response.status(...)` and `response.send(...)`, also inside the app's functions it calls. A `@throws` or `@requestBody` tag that can't be documented is reported as a warning.

## 0.2.1

### Patch Changes

- [#10](https://github.com/enzopita/adonisjs-packages/pull/10) [`13ee47c`](https://github.com/enzopita/adonisjs-packages/commit/13ee47c271cb6b6266367feee2b97652ceff1342) Thanks [@enzopita](https://github.com/enzopita)! - A route behind several middleware mapped in `middlewareSecurity` now requires all their schemes together, in one Security Requirement Object. Before, each scheme was a separate entry of `security`, so the document listed them as alternatives.

## 0.2.0

### Minor Changes

- [#8](https://github.com/enzopita/adonisjs-packages/pull/8) [`5096bdf`](https://github.com/enzopita/adonisjs-packages/commit/5096bdfb9bdc226ac2314f803c269fadab564473) Thanks [@enzopita](https://github.com/enzopita)! - Serve the document on a docs page with Scalar, Swagger UI or Redoc through `openapiRoutes()` from `@enzopita/adonisjs-openapi/routes`, and write it during `node ace build` with the `@enzopita/adonisjs-openapi/build_hook` build hook.

- [#5](https://github.com/enzopita/adonisjs-packages/pull/5) [`6cbc990`](https://github.com/enzopita/adonisjs-packages/commit/6cbc9901993d95e6d0e58cfae8477168e091961c) Thanks [@enzopita](https://github.com/enzopita)! - Operations and responses now carry more of what the app already says, still with no annotations to import:

  - The doc comment on a controller method gives the operation its `summary`, `description` and `deprecated` flag. `@tags` sets its tags, on the method or on the class, and `@throws {404} User not found` adds a response.
  - Status codes come from the response helper the handler returns, such as `response.created()` or `response.noContent()`, with or without Tuyau installed. Bodyless responses such as `204` have no `content`.
  - Routes behind a middleware mapped in `middlewareSecurity` get a `401` response.
  - The transformer types in `.adonisjs/client/data.d.ts` become named schemas in `components.schemas`, referenced with `$ref`. The `422` body is the shared `ValidationError` schema.
  - The config accepts top-level `tags` and the full OpenAPI Info Object (`summary`, `termsOfService`, `contact`, `license`).

### Patch Changes

- [#8](https://github.com/enzopita/adonisjs-packages/pull/8) [`5096bdf`](https://github.com/enzopita/adonisjs-packages/commit/5096bdfb9bdc226ac2314f803c269fadab564473) Thanks [@enzopita](https://github.com/enzopita)! - Importing the package no longer loads the TypeScript compiler and `@adonisjs/assembler`, so `config/openapi.ts` no longer pulls them in when the app boots. `generateDocument()` loads them on its first call.

- [#8](https://github.com/enzopita/adonisjs-packages/pull/8) [`5096bdf`](https://github.com/enzopita/adonisjs-packages/commit/5096bdfb9bdc226ac2314f803c269fadab564473) Thanks [@enzopita](https://github.com/enzopita)! - Named closure routes are left out of the document, like unnamed ones, because they have no types to read.

## 0.1.0

### Minor Changes

- [`9b0b62e`](https://github.com/enzopita/adonisjs-packages/commit/9b0b62eb5668144d3e72e14638b4994b774d0ad0) Thanks [@enzopita](https://github.com/enzopita)! - First release: `node ace openapi:generate` writes an OpenAPI 3.1 document from the routes, VineJS validators and transformers of an AdonisJS 7 app.
