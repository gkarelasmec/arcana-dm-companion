// Returns focus to the control that opened a dialog once it closes, as the native <dialog> the engine used did. Vuetify
// does this only for dialogs opened through its activator slot.

export function useReturnFocus(activeElement = () => document.activeElement) {
  let opener = null
  return {
    /** Call when the dialog opens. */
    remember() {
      opener = activeElement()
    },
    /** Call after the dialog has closed. A control that left the page (the screen changed) is skipped. */
    restore() {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      opener = null
    },
  }
}
