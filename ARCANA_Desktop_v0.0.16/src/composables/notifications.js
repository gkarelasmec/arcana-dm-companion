import { ref } from 'vue'

const limit = 30
const toastDuration = 3500
let nextId = 0
let toastTimer

export const notifications = ref([])

/** The message at the bottom of the window (ArcanaToast.vue). The text stays after the toast is hidden. */
export const toast = ref({ message: '', visible: false })

export function recordNotification(message) {
  notifications.value = [
    { id: ++nextId, message, time: Date.now() },
    ...notifications.value.slice(0, limit - 1),
  ]
}

/**
 * Records a message and shows it for three and a half seconds. A newer message replaces it and starts the time again.
 * The timer is here, not in the snackbar, so pointing at the message doesn't hold it.
 */
export function showToast(message) {
  recordNotification(message)
  toast.value = { message, visible: true }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = { message, visible: false }
  }, toastDuration)
}
