<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useWebSocket } from '@vueuse/core'

type ChatItem = {
  id: number
  direction: 'in' | 'out' | 'sys'
  text: string
  time: string
}

const url = ref(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)
const input = ref('Hello, WebSocket!')
const history = ref<ChatItem[]>([])
let seq = 0

const formatTime = (d = new Date()) =>
  `${d.getHours().toString().padStart(2, '0')}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`

const pushItem = (direction: ChatItem['direction'], text: string) => {
  history.value.push({ id: ++seq, direction, text, time: formatTime() })
}

const { status, data, send, open, close } = useWebSocket(url, {
  immediate: true,
  autoReconnect: {
    retries: 3,
    delay: 1500,
    onFailed() {
      pushItem('sys', '自动重连失败（已达最大重试次数）')
    },
  },
  heartbeat: {
    message: 'ping',
    interval: 10_000,
    pongTimeout: 3_000,
  },
  onConnected() {
    pushItem('sys', '已连接')
  },
  onDisconnected(_ws, ev) {
    pushItem('sys', `连接断开 code=${ev.code}`)
  },
  onError() {
    pushItem('sys', '发生错误')
  },
  onMessage(_ws, ev) {
    const text = typeof ev.data === 'string' ? ev.data : '[binary data]'
    if (text === 'pong') return
    pushItem('in', text)
  },
})

watch(status, (val, old) => console.log(`[status] ${old} -> ${val}`))

const statusColor = computed(
  () =>
    ({
      OPEN: '#42b883',
      CONNECTING: '#e0a800',
      CLOSED: '#c0392b',
    })[status.value] ?? '#888',
)

const sendMessage = () => {
  const text = input.value.trim()
  if (!text) return
  if (send(text)) {
    pushItem('out', text)
    input.value = ''
  }
}
</script>

<template>
  <section class="ws">
    <h2>useWebSocket 演示</h2>

    <div class="row">
      <input v-model="url" class="url" placeholder="wss://..." />
      <span class="status" :style="{ background: statusColor }">{{ status }}</span>
    </div>

    <div class="row controls">
      <button :disabled="status === 'OPEN' || status === 'CONNECTING'" @click="open()">连接</button>
      <button :disabled="status === 'CLOSED'" @click="close()">断开</button>
    </div>

    <div class="row">
      <input
        v-model="input"
        class="msg"
        placeholder="输入消息后回车发送"
        @keyup.enter="sendMessage"
      />
      <button :disabled="status !== 'OPEN'" @click="sendMessage">发送</button>
    </div>

    <p class="hint">最近收到的原始数据：<code>{{ data ?? '（暂无）' }}</code></p>

    <ul class="log">
      <li v-for="item in history" :key="item.id" :class="item.direction">
        <span class="time">{{ item.time }}</span>
        <span class="tag">{{
          item.direction === 'in' ? '收' : item.direction === 'out' ? '发' : '系统'
        }}</span>
        <span class="text">{{ item.text }}</span>
      </li>
      <li v-if="history.length === 0" class="empty">暂无消息</li>
    </ul>
  </section>
</template>

<style scoped>
.ws {
  max-width: 640px;
  margin: 1rem auto;
  padding: 1rem 1.25rem;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 8px;
  font-size: 14px;
}

h2 {
  margin: 0 0 0.75rem;
  font-size: 1.15rem;
}

.row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 0.5rem;
}

.controls button {
  flex: 1;
}

.url,
.msg {
  flex: 1;
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--color-border, #ccc);
  border-radius: 4px;
  background: transparent;
  color: inherit;
}

button {
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-border, #ccc);
  border-radius: 4px;
  background: var(--color-background-soft, #f4f4f4);
  color: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.status {
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  color: #fff;
  font-size: 12px;
  letter-spacing: 0.5px;
}

.hint {
  margin: 0.5rem 0;
  color: var(--color-text-muted, #888);
  word-break: break-all;
}

.log {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
  max-height: 260px;
  overflow-y: auto;
  border-top: 1px dashed var(--color-border, #ddd);
}

.log li {
  display: flex;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-bottom: 1px dashed var(--color-border, #eee);
}

.log .time {
  color: #999;
  font-variant-numeric: tabular-nums;
}

.log .tag {
  min-width: 2.4em;
  text-align: center;
  border-radius: 4px;
  padding: 0 0.3rem;
  font-size: 12px;
}

.log .in .tag {
  background: #e6f4ea;
  color: #2e7d32;
}

.log .out .tag {
  background: #e8f0fe;
  color: #1a73e8;
}

.log .sys .tag {
  background: #fdecea;
  color: #c0392b;
}

.log .text {
  flex: 1;
  word-break: break-all;
}

.empty {
  color: #999;
  text-align: center;
  padding: 1rem 0;
}
</style>
