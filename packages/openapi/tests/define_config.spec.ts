import { test } from '@japa/runner'

test.group('defineConfig', () => {
  test('rejects the 0.x keys with where each one went', async ({ assert }) => {
    const { defineConfig } = await import('../src/define_config.ts')

    assert.throws(
      // SAFETY: a JavaScript config has no types to reject the removed keys, which is what this checks.
      () => defineConfig({ info: { title: 'API' }, errorResponse: 'ApiError' } as never),
      /"info" is now "document\.info", "errorResponse" is now "errors\.body"/,
    )
  })

  test('merges document and security over the defaults', async ({ assert }) => {
    const { defineConfig } = await import('../src/define_config.ts')

    const config = defineConfig({ document: { servers: [{ url: 'https://api.test' }] } })

    assert.deepEqual(config.document, {
      info: { title: 'API', version: '1.0.0' },
      servers: [{ url: 'https://api.test' }],
      tags: [],
    })
    assert.deepEqual(config.security, { schemes: {}, middleware: {} })
  })

  test('types the webhook examples by the bodies the type argument names', async ({ assert }) => {
    const { defineConfig, defineWebhooks } = await import('../src/define_config.ts')

    interface Bodies {
      'user.created': { id: number }
    }

    const config = defineConfig({
      webhooks: defineWebhooks<Bodies>({ examples: { 'user.created': { id: 1 } } }),
    })

    // @ts-expect-error the example body does not match the type of its webhook
    defineWebhooks<Bodies>({ examples: { 'user.created': { id: '1' } } })

    assert.deepEqual(config.webhooks, { examples: { 'user.created': { id: 1 } } })
  })

  test('merges each document over the top-level document', async ({ assert }) => {
    const { defineConfig, documentsOf } = await import('../src/define_config.ts')

    const config = defineConfig({
      document: { servers: [{ url: 'https://api.test' }], tags: [{ name: 'Users' }] },
      documents: {
        internal: { output: 'openapi.json' },
        public: {
          output: 'openapi.public.json',
          document: { info: { title: 'Public API', version: '1.0.0' } },
          routes: { only: ['users.'] },
          security: { only: ['apiKey'] },
        },
      },
    })

    assert.deepEqual(documentsOf(config), {
      internal: {
        output: 'openapi.json',
        routes: {},
        document: {
          info: { title: 'API', version: '1.0.0' },
          servers: [{ url: 'https://api.test' }],
          tags: [{ name: 'Users' }],
        },
      },
      public: {
        output: 'openapi.public.json',
        routes: { only: ['users.'] },
        security: { only: ['apiKey'] },
        document: {
          info: { title: 'Public API', version: '1.0.0' },
          servers: [{ url: 'https://api.test' }],
          tags: [{ name: 'Users' }],
        },
      },
    })
  })

  test('names the config without documents default', async ({ assert }) => {
    const { defineConfig, documentsOf } = await import('../src/define_config.ts')

    assert.deepEqual(Object.keys(documentsOf(defineConfig())), ['default'])
  })

  test('rejects documents that the top-level output or routes would be ignored by', async ({
    assert,
  }) => {
    const { defineConfig } = await import('../src/define_config.ts')
    const documents = { public: { output: 'openapi.public.json' } }

    assert.throws(
      () => defineConfig({ output: 'openapi.json', documents }),
      /with "documents", set "output" in each document instead/,
    )
    assert.throws(
      () => defineConfig({ routes: { only: ['users.'] }, documents }),
      /with "documents", set "routes" in each document instead/,
    )
    assert.throws(() => defineConfig({ documents: {} }), /"documents" needs at least one document/)
  })

  test('rejects two documents written to one file, and a filter with only and except', async ({
    assert,
  }) => {
    const { defineConfig } = await import('../src/define_config.ts')

    assert.throws(
      () =>
        defineConfig({
          documents: { internal: { output: 'openapi.json' }, public: { output: 'openapi.json' } },
        }),
      /the documents internal and public both write to "openapi.json"/,
    )
    assert.throws(
      () =>
        defineConfig({
          documents: { public: { output: 'a.json', webhooks: { only: ['a'], except: ['b'] } } },
        }),
      /use either "documents\.public\.webhooks\.only" or "documents\.public\.webhooks\.except"/,
    )
  })
})
