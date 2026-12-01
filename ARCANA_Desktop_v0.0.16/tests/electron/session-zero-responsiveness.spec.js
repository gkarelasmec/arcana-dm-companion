import { expect, test } from '@playwright/test'
import { createCampaign } from '../e2e/arcana.js'
import { withDesktop } from './desktop.js'

test('samples renderer and main responsiveness during synthetic Session Zero editing', async () => {
  await withDesktop(async ({ start, close }) => {
    const { app, window } = await start()
    const lifecycle = []
    app.process().stdout.on('data', chunk => {
      for (const event of ['renderer-unresponsive', 'renderer-responsive', 'close-request', 'close-ack-confirmed']) {
        if (String(chunk).includes(event)) lifecycle.push(event)
      }
    })
    await window.evaluate(() => {
      const metrics = { count: 0, maxMs: 0, timings: [], phases: [] }
      window.arcanaAcceptanceMetrics = metrics
      new PerformanceObserver(list => {
        for (const task of list.getEntries()) {
          metrics.count++
          if (metrics.timings.length < 64) metrics.timings.push([task.startTime, task.duration])
          metrics.maxMs = Math.max(metrics.maxMs, task.duration)
        }
      }).observe({ type: 'longtask', buffered: true })
    })
    const phase = name =>
      window.evaluate(label => {
        window.arcanaAcceptanceMetrics.phases.push([performance.now(), label])
      }, name)
    await phase('create-campaign')
    await createCampaign(window, 'Synthetic freeze probe')
    await window.locator('[data-action="beginZero"]').click()
    const editor = window.getByRole('textbox', { name: 'World manuscript' })
    await phase('long-manuscript')
    await editor.fill('Synthetic manuscript paragraph. '.repeat(450))
    await editor.press('End')
    await window.keyboard.type(' Last tracked edit.', { delay: 10 })
    const timings = []
    for (let iteration = 0; iteration < 3; iteration++) {
      await phase('navigate')
      const startTime = performance.now()
      await window.locator('[data-step="7"]').click()
      await expect(window.getByRole('heading', { name: 'Campaign Story', level: 1 })).toBeVisible()
      await app.evaluate(({ app }) => app.isReady())
      await window.locator('[data-step="0"]').click()
      await expect(editor).toContainText('Last tracked edit.')
      timings.push(Math.round(performance.now() - startTime))
    }
    const metrics = await window.evaluate(() => {
      const { count, maxMs, phases, timings } = window.arcanaAcceptanceMetrics
      const events = window.arcanaPersistenceDiagnostics?.() || []
      return {
        count,
        maxMs,
        tasks: timings.map(([start, duration]) => ({
          duration: Math.round(duration),
          phase: phases.findLast(([at]) => at <= start)?.[1] || 'startup',
          persistence: events
            .filter(event => event.at >= start && event.at <= start + duration)
            .map(({ event, ms, depth }) => ({ event, ms, depth })),
        })),
      }
    })
    await close()
    console.log(JSON.stringify({ timingsMs: timings, rendererLongTasks: metrics, lifecycle }))
    expect(lifecycle).not.toContain('renderer-unresponsive')
  })
})
