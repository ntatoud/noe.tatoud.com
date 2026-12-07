import { createColorScheme, createLocalStorage } from '@ui-sdk/core'

// Same key and raw `light`/`dark` values as the old hand-rolled toggle, so saved choices carry over.
export const colorScheme = createColorScheme({
  storage: createLocalStorage('theme'),
  global: true,
})
