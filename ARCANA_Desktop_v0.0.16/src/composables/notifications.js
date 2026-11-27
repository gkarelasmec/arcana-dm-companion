import { ref } from 'vue'

const limit = 30
let nextId = 0

export const notifications = ref([])

export function recordNotification(message) {
  notifications.value = [
    { id: ++nextId, message, time: Date.now() },
    ...notifications.value.slice(0, limit - 1),
  ]
}
