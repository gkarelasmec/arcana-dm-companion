// Minimal Chrome DevTools Protocol client (no dependencies): launches headless Chrome with a
// throwaway profile and exposes evaluate/navigate helpers for end-to-end checks.
import {spawn} from 'node:child_process'
import {mkdtempSync, rmSync, existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const sleep = ms => new Promise(r => setTimeout(r, ms))

export async function launchBrowser({port = 9333, width = 1400, height = 900} = {}) {
  const exe = process.env.CHROME_PATH || CHROME_CANDIDATES.find(existsSync)
  if (!exe) throw new Error('No Chrome/Edge found; set CHROME_PATH')
  const profile = mkdtempSync(join(tmpdir(), 'arcana-e2e-'))
  const child = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, '--no-first-run', '--disable-gpu', 'about:blank'], {stdio: 'ignore'})
  let targets
  for (let i = 0; i < 50 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json() } catch { await sleep(200) }
  }
  const page = targets?.find(t => t.type === 'page')
  if (!page) { child.kill(); throw new Error('Chrome did not start') }
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
  let id = 0
  const pending = new Map(), consoleLog = []
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) { const {res, rej} = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result) }
    else if (msg.method === 'Runtime.consoleAPICalled') consoleLog.push(`${msg.params.type}: ${msg.params.args.map(a => a.value ?? a.description).join(' ')}`)
    else if (msg.method === 'Runtime.exceptionThrown') consoleLog.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text))
  }
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params})) })
  await send('Runtime.enable'); await send('Page.enable')
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  return {
    evaluate, consoleLog, send,
    // Runs a real function in the page: run((a, b) => ..., a, b). Avoids string-escaping bugs.
    run: (fn, ...args) => evaluate(`(${fn})(...${JSON.stringify(args)})`),
    async goto(url) { await send('Page.navigate', {url}); await sleep(800) },
    async waitFor(expression, timeout = 10000) {
      const t0 = Date.now()
      while (Date.now() - t0 < timeout) { try { if (await evaluate(expression)) return true } catch {} await sleep(100) }
      throw new Error('Timed out waiting for: ' + expression + '\nconsole:\n' + consoleLog.slice(-8).join('\n'))
    },
    sleep,
    // Real mouse input (generates trusted pointer events): type is mousePressed | mouseMoved | mouseReleased.
    mouse: (type, x, y) => send('Input.dispatchMouseEvent', {type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1}),
    async screenshot(file) { const {data} = await send('Page.captureScreenshot', {format: 'png'}); (await import('node:fs')).writeFileSync(file, Buffer.from(data, 'base64')) },
    async close() { try { ws.close() } catch {} child.kill(); await sleep(300); try { rmSync(profile, {recursive: true, force: true}) } catch {} },
  }
}
