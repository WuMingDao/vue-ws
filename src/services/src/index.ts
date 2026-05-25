import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import type { WSContext } from 'hono/ws'

const app = new Hono()
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

const clients = new Set<WSContext>()
let clientSeq = 0

app.get('/', (c) =>
  c.text('Hono WS server is running. Connect to ws://localhost:3000/ws'),
)

app.get(
  '/ws',
  upgradeWebSocket(() => {
    const id = ++clientSeq
    return {
      onOpen(_evt, ws) {
        clients.add(ws)
        console.log(`[ws] client #${id} connected, total=${clients.size}`)
        ws.send(JSON.stringify({ type: 'welcome', id, online: clients.size }))
      },
      onMessage(evt, ws) {
        const raw = typeof evt.data === 'string' ? evt.data : '[binary]'
        console.log(`[ws] <- #${id}: ${raw}`)

        if (raw === 'ping') {
          ws.send('pong')
          return
        }

        ws.send(`echo: ${raw}`)
      },
      onClose(_evt, ws) {
        clients.delete(ws)
        console.log(`[ws] client #${id} disconnected, total=${clients.size}`)
      },
      onError(_evt, ws) {
        clients.delete(ws)
      },
    }
  }),
)

setInterval(() => {
  if (clients.size === 0) return
  const payload = JSON.stringify({
    type: 'tick',
    time: new Date().toISOString(),
    online: clients.size,
  })
  for (const ws of clients) ws.send(payload)
}, 5000)

const server = serve({ fetch: app.fetch, port: 5555 }, (info) => {
  console.log(`HTTP on http://localhost:${info.port}`)
  console.log(`WS   on ws://localhost:${info.port}/ws`)
})

injectWebSocket(server)
