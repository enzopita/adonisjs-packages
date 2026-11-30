import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from '@japa/runner'
import type { OpenApiDocument } from '../src/types.ts'
import { copyPlayground, run, withDocuments } from './support/playground.ts'

const failure = (error: { stdout: string; stderr: string }) => ({
  failed: true,
  output: `${error.stdout}${error.stderr}`,
})

async function ace(dir: string, ...args: string[]) {
  return run('node', ['ace', ...args], { cwd: dir }).then(
    ({ stdout, stderr }) => ({ failed: false, output: `${stdout}${stderr}` }),
    failure,
  )
}

test.group('documents: several documents from one config', group => {
  let dir: string
  let logs: string
  let internal: OpenApiDocument
  let publicDocument: OpenApiDocument

  group.setup(async () => {
    dir = await copyPlayground(withDocuments)
    ;({ output: logs } = await ace(dir, 'openapi:generate'))

    internal = JSON.parse(await readFile(join(dir, 'openapi.json'), 'utf8'))
    publicDocument = JSON.parse(await readFile(join(dir, 'openapi.public.json'), 'utf8'))
  })

  test('writes each document with only its routes', ({ assert }) => {
    assert.include(logs, 'openapi.json')
    assert.include(logs, 'openapi.public.json')
    assert.equal(publicDocument.info.title, 'Public API')
    assert.equal(internal.info.title, 'API')
    assert.sameMembers(Object.keys(publicDocument.paths), [
      '/api/v1/account/avatar',
      '/api/v1/users/{id}',
    ])
    assert.notProperty(internal.paths, '/api/v1/account/avatar')
    assert.property(internal.paths, '/api/v1/auth/login')
  })

  test('keeps only the requirements security.only allows', ({ assert }) => {
    const avatar = publicDocument.paths['/api/v1/account/avatar']!

    assert.deepEqual(avatar.put!.security, [{ apiKey: [] }])
    assert.deepEqual(avatar.delete!.security, [{ apiKey: [] }])
    assert.deepEqual(Object.keys(publicDocument.components.securitySchemes), ['apiKey'])
    assert.sameMembers(Object.keys(internal.components.securitySchemes), [
      'accessToken',
      'apiKey',
      'tenant',
    ])
  })

  test('leaves out an operation no allowed requirement secures, with OA-D001', ({ assert }) => {
    assert.notProperty(publicDocument.paths, '/api/v1/account/profile')
    assert.property(internal.paths, '/api/v1/account/profile')
    assert.include(logs, 'OA-D001 profile.profile.show')
  })

  test('keeps the components and tags its operations and webhooks reach', ({ assert }) => {
    const schemas = Object.keys(publicDocument.components.schemas)

    assert.notInclude(schemas, 'auth.new_account.store.body')
    assert.notInclude(schemas, 'Webhook.user.deleted')
    assert.include(schemas, 'Webhook.user.created')
    assert.include(schemas, 'User')
    assert.include(Object.keys(internal.components.schemas), 'auth.new_account.store.body')
    assert.deepEqual(Object.keys(publicDocument.webhooks!), ['user.created'])
    assert.deepEqual(
      publicDocument.tags!.map(tag => tag.name),
      ['Account', 'Users'],
    )
    assert.notInclude(Object.keys(publicDocument.components.responses ?? {}), 'EmailTakenException')
  })

  test('lists in ErrorCode only the codes its own operations answer with', ({ assert }) => {
    const codes = (document: OpenApiDocument) => document.components.schemas.ErrorCode!.enum!

    assert.include(codes(internal), 'E_EMAIL_TAKEN')
    assert.notInclude(codes(publicDocument), 'E_EMAIL_TAKEN')
    assert.isNotEmpty(codes(publicDocument))
  })

  test('fails openapi:check when either document is stale', async ({ assert }) => {
    assert.isFalse((await ace(dir, 'openapi:check')).failed)

    const file = join(dir, 'openapi.public.json')
    const written = await readFile(file, 'utf8')

    await writeFile(file, written.replace('"Public API"', '"Stale API"'))

    const stale = await ace(dir, 'openapi:check')
    const internalOnly = await ace(dir, 'openapi:check', '--document=internal')

    await writeFile(file, written)
    await writeFile(join(dir, 'openapi.json'), '{}')

    const internalStale = await ace(dir, 'openapi:check')

    assert.isTrue(stale.failed)
    assert.include(stale.output, 'openapi.public.json is out of date')
    assert.include(stale.output, 'openapi.json is up to date')
    assert.isFalse(internalOnly.failed)
    assert.notInclude(internalOnly.output, 'openapi.public.json')
    assert.isTrue(internalStale.failed)
    assert.include(internalStale.output, 'openapi.json is out of date')
  })

  test('fails on a --document the config does not have', async ({ assert }) => {
    const { failed, output } = await ace(dir, 'openapi:generate', '--document=partner')

    assert.isTrue(failed)
    assert.include(output, 'no document is named partner, the config has internal, public')
  })

  test('ships every document with the build', async ({ assert }) => {
    await run('node', ['ace', 'build'], { cwd: dir })

    for (const file of ['openapi.json', 'openapi.public.json'])
      assert.deepEqual(
        JSON.parse(await readFile(join(dir, 'build', file), 'utf8')),
        JSON.parse(await readFile(join(dir, file), 'utf8')),
      )
  })
})
