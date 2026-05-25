<script setup lang="ts">
import WebSocketDemo from './components/WebSocketDemo.vue'
</script>

<template>
  <header>
    <img alt="Vue logo" class="logo" src="./assets/logo.svg" width="80" height="80" />
    <h1>Vue + useWebSocket Demo</h1>
  </header>

  <main>
    <WebSocketDemo />
  </main>
</template>

<style scoped>
header {
  display: flex;
  align-items: center;
  gap: 1rem;
  justify-content: center;
  padding: 1rem 0;
}

.logo {
  display: block;
}

h1 {
  font-size: 1.4rem;
  margin: 0;
}
</style>
