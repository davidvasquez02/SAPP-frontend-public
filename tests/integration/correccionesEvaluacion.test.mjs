import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import test from 'node:test'
import { preview } from 'vite'

// Ejecutar después de npm run build con el Playwright del entorno.
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.SAPP_PLAYWRIGHT_MODULE || 'playwright')

test('portal del jurado: entrega de la subsanación desde su enlace personal', { timeout: 120000 }, async t => {
  const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
  t.after(() => new Promise(resolve => { server.httpServer.close(resolve); server.httpServer.closeAllConnections() }))
  const browser = await chromium.launch({ channel: process.env.SAPP_BROWSER_CHANNEL || 'msedge' })
  t.after(() => browser.close())
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port

  const baseSession = {
    nombreJurado: 'Jurado de prueba', idioma: 'ES', estadoInvitacion: 'Aceptada',
    titulo: 'Trabajo de grado de prueba', rondaConceptos: 2, puedeResponderInvitacion: false,
    evaluaciones: [{ momentoCodigo: 'CONCEPTO_DOCUMENTO', conceptoCodigo: 'DESFAVORABLE', ronda: 1 }],
    puedeEvaluar: true, momentosPendientes: [{ codigo: 'CONCEPTO_DOCUMENTO', requiereConcepto: true }],
    documentoDisponible: true, documentoNombre: 'corregido.pdf', cartaRespuestasNombre: 'carta.pdf',
  }
  const pdfs = {
    documento: { name: 'corregido.pdf', bytes: '%PDF-1.7 corregido' },
    'carta-respuestas': { name: 'carta.pdf', bytes: '%PDF-1.7 carta' },
  }

  const open = async (subtest, token, session, viewport) => {
    let currentSession = session
    const submitted = []
    const context = await browser.newContext({ viewport, acceptDownloads: true })
    subtest.after(() => context.close())
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const requests = []
    const api = '/api/sapp/evaluacion/' + token
    await page.route(new RegExp(api + '(?:/[^/?]+)?$'), async route => {
      const path = new URL(route.request().url()).pathname
      requests.push(path)
      if (path === api) {
        await route.fulfill({ json: { ok: true, data: currentSession } })
        return
      }
      if (path === api + '/evaluacion' && route.request().method() === 'POST') {
        const evaluacion = route.request().postDataJSON()
        submitted.push(evaluacion)
        currentSession = {
          ...session, puedeEvaluar: false, momentosPendientes: [],
          evaluaciones: [{ momentoCodigo: evaluacion.momentoCodigo, conceptoCodigo: evaluacion.conceptoCodigo,
            correccionesNombreArchivo: evaluacion.archivoCorrecciones?.nombreArchivo }],
        }
        await route.fulfill({ json: { ok: true, data: currentSession.evaluaciones[0] } })
        return
      }
      const pdf = pdfs[path.slice(api.length + 1)]
      if (!pdf) {
        await route.abort()
        return
      }
      await route.fulfill({ json: { ok: true, data: {
        nombreArchivo: pdf.name,
        mimeType: 'application/pdf',
        tamanoBytes: Buffer.byteLength(pdf.bytes),
        contenidoBase64: Buffer.from(pdf.bytes).toString('base64'),
      } } })
    })
    const response = await page.goto(origin + '/evaluacion/' + token)
    assert.ok(response?.ok())
    await page.getByRole('heading', { name: /Jurado de prueba/i }).waitFor()
    return { page, api, requests, submitted }
  }

  await t.test('en español descarga dos PDF distintos con el mismo enlace', async s => {
    const { page, api, requests } = await open(s, 'revisor-con-carta', baseSession, { width: 1280, height: 800 })
    await page.getByRole('heading', { name: 'Nuevo concepto sobre las correcciones' }).waitFor()
    for (const [name, endpoint] of [
      ['Descargar documento corregido', 'documento'],
      ['Descargar carta de respuestas a las observaciones', 'carta-respuestas'],
    ]) {
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()])
      assert.equal(download.suggestedFilename(), pdfs[endpoint].name)
      assert.equal(await readFile(await download.path(), 'utf8'), pdfs[endpoint].bytes)
      assert.ok(requests.includes(api + '/' + endpoint))
    }
  })

  await t.test('sin carta conserva la descarga del corregido en inglés y en móvil', async s => {
    const { page } = await open(s, 'revisor-sin-carta', {
      ...baseSession, idioma: 'EN', cartaRespuestasNombre: null,
    }, { width: 390, height: 844 })
    const button = page.getByRole('button', { name: 'Download revised document' })
    await button.waitFor()
    assert.equal(await page.getByRole('button', { name: 'Download response letter' }).count(), 0)
    const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
    assert.equal(download.suggestedFilename(), pdfs.documento.name)
  })

  await t.test('permite registrar un concepto sin archivos', async s => {
    const { page, submitted } = await open(s, 'concepto-sin-pdf', baseSession, { width: 1280, height: 800 })
    await page.getByRole('radio', { name: /^Favorable El trabajo/ }).check()
    assert.equal(await page.getByLabel(/Rúbrica diligenciada/).getAttribute('required'), null)
    assert.equal(await page.getByLabel(/PDF de correcciones/).getAttribute('required'), null)
    await page.getByRole('button', { name: 'Guardar evaluación' }).click()
    await page.getByText('Tu evaluación fue registrada correctamente.').waitFor()
    assert.equal(submitted.length, 1)
    assert.equal(submitted[0].momentoCodigo, 'CONCEPTO_DOCUMENTO')
    assert.equal(submitted[0].rubricaContenidoBase64, undefined)
    assert.equal(submitted[0].archivoCorrecciones, undefined)
  })

  await t.test('un PDF de correcciones se envía con las observaciones y sin necesidad de rúbrica', async s => {
    const { page, submitted } = await open(s, 'concepto-con-pdf', baseSession, { width: 390, height: 844 })
    await page.getByRole('radio', { name: /^Desfavorable/ }).check()
    await page.getByRole('textbox', { name: /Observaciones/ }).fill('Revisar las referencias')
    const input = page.getByLabel(/PDF de correcciones/)
    await input.setInputFiles({ name: 'imagen.png', mimeType: 'image/png', buffer: Buffer.from('imagen') })
    await page.getByRole('alert').getByText('El archivo debe ser un PDF.').waitFor()
    const bytes = Buffer.from('%PDF-1.7 correcciones')
    await input.setInputFiles({ name: 'informe.pdf', mimeType: 'application/pdf', buffer: bytes })
    await page.getByRole('button', { name: 'Guardar evaluación' }).click()
    await page.getByText('PDF de correcciones: informe.pdf').waitFor()
    assert.equal(submitted.length, 1)
    assert.equal(submitted[0].observaciones, 'Revisar las referencias')
    assert.equal(submitted[0].rubricaContenidoBase64, undefined)
    assert.deepEqual(submitted[0].archivoCorrecciones, {
      nombreArchivo: 'informe.pdf', mimeType: 'application/pdf', contenidoBase64: bytes.toString('base64'),
    })
  })

  await t.test('la sustentación mantiene la rúbrica obligatoria y no ofrece el PDF de correcciones', async s => {
    const { page } = await open(s, 'sustentacion-sin-correcciones', {
      ...baseSession, momentosPendientes: [{ codigo: 'SUSTENTACION', requiereResultado: true }],
    }, { width: 390, height: 844 })
    await page.getByRole('heading', { name: 'Evaluación de la sustentación' }).waitFor()
    assert.notEqual(await page.getByLabel(/Rúbrica diligenciada/).getAttribute('required'), null)
    assert.equal(await page.getByLabel(/PDF de correcciones/).count(), 0)
  })

  await t.test('el jurado favorable conserva su concepto y no dispone de las correcciones', async s => {
    const { page, api, requests } = await open(s, 'jurado-favorable', {
      ...baseSession, puedeEvaluar: false, momentosPendientes: [],
      documentoDisponible: false, documentoNombre: null, cartaRespuestasNombre: null,
      evaluaciones: [{ momentoCodigo: 'CONCEPTO_DOCUMENTO', conceptoCodigo: 'FAVORABLE', ronda: 1 }],
    }, { width: 390, height: 844 })
    await page.getByText('Favorable', { exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: /Descargar documento corregido|Descargar carta/ }).count(), 0)
    assert.equal(await page.getByRole('heading', { name: 'Nuevo concepto sobre las correcciones' }).count(), 0)
    assert.deepEqual(requests, [api])
  })
})
