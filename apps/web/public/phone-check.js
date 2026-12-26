// Temporary, never to be merged: writes on the page what a phone makes of the room, in three tries.
;(() => {
  const KEY = 'phone-check-2'
  const TRIES = ['with the fix', 'programs of #236 and #237']
  const saved = JSON.parse(sessionStorage.getItem(KEY) || '[]')
  const turn = saved.length
  if (location.pathname !== '/') return
  const lines = []
  const t0 = performance.now()
  const box = document.createElement('div')
  box.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;z-index:99999;max-height:62vh;overflow:auto;background:#000d;color:#fff;font:11px/1.35 monospace;padding:8px;white-space:pre-wrap;word-break:break-word'
  const text = () =>
    saved
      .map((l, i) => `== ${i + 1}. ${TRIES[i]}\n${l.join('\n')}`)
      .concat(
        turn < TRIES.length
          ? [`== ${turn + 1}. ${TRIES[turn]} (running)\n${lines.join('\n')}`]
          : [],
      )
      .join('\n')
  const show = () => {
    if (!box.isConnected && document.body) document.body.append(box)
    if (turn < TRIES.length) box.textContent = text()
  }
  const log = (m) => {
    lines.push(`${String(Math.round(performance.now() - t0)).padStart(5)} ${m}`)
    show()
  }
  if (turn >= TRIES.length) {
    addEventListener('DOMContentLoaded', () => {
      show()
      box.textContent = ''
      const say = document.createElement('div')
      say.textContent =
        'Fini. Touche « Copier », puis colle le texte à Claude (ou fais une capture).'
      say.style.cssText = 'font-size:14px;font-weight:bold;margin-bottom:6px'
      const row = document.createElement('div')
      const button = (label, act) => {
        const b = document.createElement('button')
        b.textContent = label
        b.style.cssText =
          'font:bold 15px sans-serif;padding:12px 18px;margin:0 8px 8px 0;background:#fc5;color:#000;border:0'
        b.onclick = () => act(b)
        row.append(b)
      }
      const out = document.createElement('div')
      out.textContent = text()
      button('Copier', async (b) => {
        try {
          await navigator.clipboard.writeText(text())
          b.textContent = 'Copié'
        } catch {
          getSelection().selectAllChildren(out)
          b.textContent = 'Sélectionné : copie à la main'
        }
      })
      button('Recommencer', () => {
        sessionStorage.removeItem(KEY)
        location.reload()
      })
      box.append(say, row, out)
    })
    return
  }
  const root = document.documentElement
  if (turn === 1) {
    root.removeAttribute('data-game')
    addEventListener('load', async () => {
      const gl = document.createElement('canvas').getContext('webgl2')
      for (const { label, vertex, fragment } of await (
        await fetch('/phone-shaders.json')
      ).json()) {
        const program = gl.createProgram()
        const shaders = [
          [gl.VERTEX_SHADER, vertex],
          [gl.FRAGMENT_SHADER, fragment],
        ].map(([type, source]) => {
          const shader = gl.createShader(type)
          gl.shaderSource(shader, source)
          gl.compileShader(shader)
          gl.attachShader(program, shader)
          return shader
        })
        gl.linkProgram(program)
        const isLinked = gl.getProgramParameter(program, gl.LINK_STATUS)
        log(
          `${label}, ${fragment.length} letters: ${isLinked ? 'ok' : 'REFUSED'}`,
        )
        if (!isLinked)
          log(
            [
              gl.getProgramInfoLog(program),
              ...shaders.map((shader) => gl.getShaderInfoLog(shader)),
            ].join(' '),
          )
        await new Promise((resume) => setTimeout(resume, 30))
      }
      log(`error ${gl.getError()}, lost ${gl.isContextLost()}`)
      sessionStorage.setItem(KEY, JSON.stringify([...saved, lines]))
      setTimeout(() => location.reload(), 600)
    })
    return
  }
  if (turn === 0) {
    log(navigator.userAgent)
    log(
      `${innerWidth}x${innerHeight} dpr ${devicePixelRatio} cores ${navigator.hardwareConcurrency} memory ${navigator.deviceMemory} calm ${matchMedia('(prefers-reduced-motion: reduce)').matches} dark ${matchMedia('(prefers-color-scheme: dark)').matches} room ${localStorage.getItem('room')}`,
    )
  }
  addEventListener(
    'error',
    (e) => log(`ERROR ${e.message || (e.target && e.target.src)}`),
    true,
  )
  addEventListener('unhandledrejection', (e) => log(`REJECTED ${e.reason}`))
  const complain = console.error
  console.error = (...a) => {
    log(
      `console: ${a
        .map((x) => (x && x.stack) || x)
        .join(' ')
        .slice(0, 700)}`,
    )
    complain(...a)
  }

  const P = WebGL2RenderingContext.prototype
  const hook = (name, make) => {
    const real = P[name]
    P[name] = make(real)
  }
  const names = new Map(),
    bakes = new Set(),
    checked = new Set(),
    linked = new Set()
  let program = null,
    baked = 0,
    bakeStart = 0,
    wants = 0,
    frames = 0
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    const gl = getContext.call(this, kind, options)
    if (!kind.startsWith('webgl')) return gl
    log(`${kind}: ${gl ? 'ok' : 'NONE'}`)
    this.addEventListener('webglcontextcreationerror', (e) =>
      log(`CREATION ERROR ${e.statusMessage}`),
    )
    this.addEventListener('webglcontextlost', (e) =>
      log(`CONTEXT LOST ${e.statusMessage || ''}`),
    )
    this.addEventListener('webglcontextrestored', () => log('context restored'))
    if (gl && turn === 0) {
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      log(
        `gpu ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`,
      )
      log(
        [
          'MAX_TEXTURE_SIZE',
          'MAX_3D_TEXTURE_SIZE',
          'MAX_DRAW_BUFFERS',
          'MAX_COLOR_ATTACHMENTS',
          'MAX_TEXTURE_IMAGE_UNITS',
          'MAX_FRAGMENT_UNIFORM_VECTORS',
          'MAX_VARYING_VECTORS',
        ]
          .map((n) => `${n.replace('MAX_', '')} ${gl.getParameter(gl[n])}`)
          .join(', '),
      )
      const p = (k) => {
        const f = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl[k])
        return `${k} ${f.rangeMax}/${f.precision}`
      }
      log(
        ['HIGH_FLOAT', 'MEDIUM_FLOAT', 'MEDIUM_INT', 'HIGH_INT']
          .map(p)
          .join(', '),
      )
    }
    return gl
  }
  hook(
    'attachShader',
    (real) =>
      function (p, s) {
        const source = this.getShaderSource(s) || ''
        const name = source.includes('int RAYS')
          ? 'bake'
          : source.includes('starAt')
            ? 'ink'
            : source.includes('u_ambient')
              ? 'room'
              : null
        if (name) names.set(p, name)
        if (name === 'bake') bakes.add(p)
        return real.call(this, p, s)
      },
  )
  hook(
    'getProgramParameter',
    (real) =>
      function (p, what) {
        const answer = real.call(this, p, what)
        if (what === this.LINK_STATUS && !linked.has(p)) {
          linked.add(p)
          log(`program ${names.get(p) || 'speck'} linked ${answer}`)
          if (!answer) {
            log(`  ${this.getProgramInfoLog(p)}`)
            for (const s of this.getAttachedShaders(p) || [])
              log(`  ${this.getShaderInfoLog(s)}`)
          }
        }
        return answer
      },
  )
  hook(
    'useProgram',
    (real) =>
      function (p) {
        program = p
        return real.call(this, p)
      },
  )
  hook(
    'fenceSync',
    (real) =>
      function (...a) {
        log(`waiting for the gpu, ${baked} bakes, error ${this.getError()}`)
        bakeStart = performance.now()
        return real.apply(this, a)
      },
  )
  hook(
    'getSyncParameter',
    (real) =>
      function (...a) {
        const answer = real.apply(this, a)
        if (answer === this.SIGNALED && bakeStart) {
          log(`gpu done in ${Math.round(performance.now() - bakeStart)} ms`)
          bakeStart = 0
        }
        return answer
      },
  )
  const status = (gl) => {
    const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
    return s === gl.FRAMEBUFFER_COMPLETE ? 'complete' : `INCOMPLETE ${s}`
  }
  function look(gl) {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight,
      px = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
    const colors = new Set()
    let solid = 0
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 255) solid++
      colors.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])
    }
    log(
      `picture ${w}x${h}: ${Math.round((400 * solid) / px.length)}% solid, ${colors.size} colors, error ${gl.getError()}`,
    )
  }
  hook(
    'drawArrays',
    (real) =>
      function (mode, first, count) {
        const isBake = bakes.has(program)
        const name = isBake
          ? 'bake'
          : count === 3
            ? 'ink'
            : names.get(program) || 'speck'
        if (!checked.has(name)) {
          checked.add(name)
          log(
            `first ${name}: framebuffer ${status(this)}, error ${this.getError()}`,
          )
        }
        if (!isBake) {
          real.call(this, mode, first, count)
          if (name === 'ink') {
            frames++
            if (wants > 0) {
              wants--
              look(this)
            }
          }
          return
        }
        baked++
        real.call(this, mode, first, count)
      },
  )
  let isOver = false
  const end = () => {
    if (isOver) return
    isOver = true
    const canvas = document.querySelector('[data-slot=room]')
    if (canvas) {
      const s = getComputedStyle(canvas),
        r = canvas.getBoundingClientRect()
      log(
        `canvas ${canvas.width}x${canvas.height} on ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.top)}, opacity ${s.opacity} ${s.visibility} ${s.display}, ready ${'ready' in canvas.dataset}`,
      )
    }
    log(
      `game ${root.dataset.game} season ${root.dataset.season} frames ${frames}`,
    )
    sessionStorage.setItem(KEY, JSON.stringify([...saved, lines]))
    setTimeout(() => location.reload(), 600)
  }
  let isSeen = false
  new MutationObserver(() => {
    if (!box.isConnected) show()
    if (!root.dataset.game && !isSeen && document.readyState !== 'loading') {
      isSeen = true
      log('THE ROOM GAVE UP')
      setTimeout(end, 1500)
    }
    if (!isSeen && document.querySelector('.room[data-ready]')) {
      isSeen = true
      log('ready')
      setTimeout(() => {
        wants = 1
      }, 700)
      setTimeout(() => {
        wants = 1
      }, 3500)
      setTimeout(end, 5500)
    }
  }).observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-ready', 'data-game'],
  })
  setTimeout(() => {
    if (!isSeen) log('STILL NOT READY after 25 s')
    end()
  }, 25000)
})()
