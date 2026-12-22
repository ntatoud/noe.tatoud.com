import { getSsrStatus } from '@tanstack/react-router/ssr/server'
import {
  StartServer,
  createStartHandler,
  defineHandlerCallback,
} from '@tanstack/react-start/server'

import { renderToStaticMarkup } from 'react-dom/server'

// Plain HTML with no hydration payload: the browser never runs React (ADR-0012).
const renderPage = defineHandlerCallback(({ router, responseHeaders }) => {
  const html = renderToStaticMarkup(<StartServer router={router} />)
  return new Response(`<!DOCTYPE html>${html}`, {
    status: getSsrStatus(router),
    headers: responseHeaders,
  })
})

/** @public Loaded by TanStack Start as its server entry. */
export default { fetch: createStartHandler(renderPage) }
