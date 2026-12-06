import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

const source = await readFile(new URL('./sw.js', import.meta.url), 'utf8')
const origin = 'https://roulette.example/'
const files = ['assets/index-HASH.js', 'index.html']
const revision = 'new'
const cacheName = 'roulette-app:/:' + revision

function setup() {
  const handlers = new Map()
  const cached = new Map()
  const opened = []
  const deleted = []
  const network = []
  const lifecycle = []
  const context = {
    URL, Request,
    manifest: { files, revision },
    self: {
      registration: { scope: origin },
      addEventListener: (name, handler) => handlers.set(name, handler),
      skipWaiting: () => lifecycle.push('skipWaiting'),
      clients: { claim: () => lifecycle.push('claim') },
    },
    caches: {
      async open(name) {
        opened.push(name)
        return {
          async addAll(requests) {
            for (const request of requests) {
              assert.equal(request.cache, 'reload')
              cached.set(request.url, request.url)
            }
          },
          async match(request, { ignoreVary } = {}) {
            if (request.headers?.has('Origin') && !ignoreVary) return undefined
            return cached.get(request.url ?? request)
          },
        }
      },
      async keys() { return [cacheName, 'roulette-app:/:old', 'other-app'] },
      async delete(name) { deleted.push(name) },
    },
    async fetch(request) {
      network.push(request.url)
      return 'network'
    },
  }
  runInNewContext(source, context)
  function fire(name, request) {
    let result
    const receive = next => { result = next }
    handlers.get(name)({ request, waitUntil: receive, respondWith: receive })
    return result
  }
  return { fire, opened, deleted, network, lifecycle, cached }
}

test('worker precaches the deployment and retires only previous roulette caches', async () => {
  const { fire, opened, cached, lifecycle, deleted } = setup()
  await fire('install')
  await fire('activate')
  assert.deepEqual(opened, [cacheName])
  assert.deepEqual([...cached.keys()], files.map(file => origin + file))
  assert.deepEqual(lifecycle, ['skipWaiting', 'claim'])
  assert.deepEqual(deleted, ['roulette-app:/:old'])
})

test('worker serves cached navigation and assets, and sends cache misses to the network', async () => {
  const { fire, network } = setup()
  await fire('install')
  assert.equal(await fire('fetch', { url: origin + '?play=1#history', mode: 'navigate', method: 'GET' }), origin + 'index.html')
  const asset = new Request(origin + files[0], { headers: { Origin: new URL(origin).origin } })
  assert.equal(await fire('fetch', asset), origin + files[0])
  assert.equal(await fire('fetch', new Request(origin + 'missing')), 'network')
  assert.equal(fire('fetch', new Request('https://other.example/')), undefined)
  assert.equal(fire('fetch', new Request(origin, { method: 'POST' })), undefined)
  assert.deepEqual(network, [origin + 'missing'])
})
