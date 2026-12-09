import { useEffect, useState, type FormEvent } from 'react'
import { browser } from 'wxt/browser'
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Settings,
} from 'lucide-react'
import { extractCleanHtml } from '@/src/lib/clean_html'
import { sendCapture, testConnection, type CaptureResponse } from '@/src/lib/api'
import {
  DEFAULT_STUDIO_URL,
  loadSettings,
  normalizeStudioUrl,
  saveSettings,
  type ExtensionSettings,
} from '@/src/lib/settings'

type TabInfo = {
  id: number
  title: string
  url: string
  hostname: string | null
  isCapturable: boolean
}

type CaptureState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'success'; result: CaptureResponse }
  | { status: 'error'; message: string }

function parseTabInfo(tab?: { id?: number; title?: string; url?: string }): TabInfo | null {
  if (!tab?.id) return null
  const url = tab.url ?? ''
  const isCapturable = url.startsWith('http://') || url.startsWith('https://')
  let hostname: string | null = null
  if (isCapturable) {
    try {
      hostname = new URL(url).hostname
    } catch {
      hostname = null
    }
  }
  return {
    id: tab.id,
    title: tab.title?.trim() || 'Pestaña actual',
    url,
    hostname,
    isCapturable,
  }
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'main' | 'settings'>('main')
  const [settings, setSettings] = useState<ExtensionSettings>({
    studioUrl: DEFAULT_STUDIO_URL,
    apiKey: '',
  })
  const [tab, setTab] = useState<TabInfo | null>(null)

  const [formUrl, setFormUrl] = useState(DEFAULT_STUDIO_URL)
  const [formKey, setFormKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'ok' | 'error'
    text: string
  } | null>(null)

  const [captureState, setCaptureState] = useState<CaptureState>({ status: 'idle' })

  useEffect(() => {
    void (async () => {
      const [loaded, tabs] = await Promise.all([
        loadSettings(),
        browser.tabs.query({ active: true, currentWindow: true }),
      ])
      setSettings(loaded)
      setFormUrl(loaded.studioUrl)
      setFormKey(loaded.apiKey)
      setTab(parseTabInfo(tabs[0]))
      if (!loaded.apiKey) {
        setView('settings')
      }
      setLoading(false)
    })()
  }, [])

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault()
    setSettingsFeedback(null)

    const cleanUrl = normalizeStudioUrl(formUrl)
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      setSettingsFeedback({
        type: 'error',
        text: 'La URL debe empezar con https:// o http://.',
      })
      return
    }

    const candidate: ExtensionSettings = {
      studioUrl: cleanUrl,
      apiKey: formKey.trim(),
    }

    setSavingSettings(true)
    const test = await testConnection(candidate)
    if (!test.ok) {
      setSavingSettings(false)
      setSettingsFeedback({ type: 'error', text: test.error })
      return
    }

    const saved = await saveSettings(candidate)
    setSettings(saved)
    setFormUrl(saved.studioUrl)
    setFormKey(saved.apiKey)
    setSavingSettings(false)
    setSettingsFeedback({ type: 'ok', text: 'Conexión verificada y guardada.' })
    setView('main')
  }

  async function handleCapture() {
    if (!tab?.isCapturable) return
    setCaptureState({ status: 'sending' })

    try {
      const [injection] = await browser.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractCleanHtml,
      })

      const payload = injection?.result
      if (!payload?.html) {
        setCaptureState({
          status: 'error',
          message: 'No se pudo leer el contenido de la pestaña.',
        })
        return
      }

      const res = await sendCapture(settings, payload)
      if (!res.ok) {
        setCaptureState({ status: 'error', message: res.error })
        return
      }

      setCaptureState({ status: 'success', result: res.data })
    } catch {
      setCaptureState({
        status: 'error',
        message: 'No se pudo acceder a la pestaña actual.',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cargando…
      </div>
    )
  }

  return (
    <div className="p-4">
      <header className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-3">
        <div>
          <h1 className="text-sm font-semibold text-zinc-900">ItineriaPlan Clipper</h1>
          <p className="text-xs text-zinc-500">Captura rápida a Studio</p>
        </div>
        {view === 'main' ? (
          <button
            type="button"
            onClick={() => {
              setSettingsFeedback(null)
              setView('settings')
            }}
            className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-100"
            title="Configuración"
          >
            <Settings className="h-4 w-4" />
          </button>
        ) : (
          settings.apiKey && (
            <button
              type="button"
              onClick={() => setView('main')}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Volver
            </button>
          )
        )}
      </header>

      {view === 'settings' ? (
        <form onSubmit={(e) => void handleSaveSettings(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">URL de Studio</label>
            <input
              type="url"
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              placeholder={DEFAULT_STUDIO_URL}
              required
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Clave API</label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={formKey}
                onChange={(e) => setFormKey(e.target.value)}
                placeholder="Pega tu EXTENSION_API_KEY"
                required
                className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-9 pl-3 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute inset-y-0 right-2 flex items-center text-zinc-500 hover:text-zinc-800"
                title={showKey ? 'Ocultar clave' : 'Ver clave'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {settingsFeedback && (
            <div
              className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                settingsFeedback.type === 'error'
                  ? 'border border-red-200 bg-red-50 text-red-700'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{settingsFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingSettings}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {savingSettings && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {savingSettings ? 'Probando conexión…' : 'Probar y guardar'}
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-3">
            <p className="truncate text-xs font-medium text-zinc-900">
              {tab?.title ?? 'Sin pestaña activa'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-zinc-500">
              {tab?.hostname ?? 'Página no capturable'}
            </p>
          </div>

          {!tab?.isCapturable && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>Abre una página web (`https://` o `http://`) para poder capturarla.</span>
            </div>
          )}

          {captureState.status === 'success' && (
            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>¡Página capturada!</span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Proveedor: {captureState.result.provider} ·{' '}
                {(captureState.result.htmlBytes / 1024).toFixed(1)} KB
              </p>
              <button
                type="button"
                onClick={() =>
                  void browser.tabs.create({ url: captureState.result.studioCaptureUrl })
                }
                className="inline-flex items-center gap-1 font-medium text-emerald-900 underline"
              >
                Ver en Studio <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          )}

          {captureState.status === 'error' && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{captureState.message}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!tab?.isCapturable || captureState.status === 'sending'}
            onClick={() => void handleCapture()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {captureState.status === 'sending' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Enviando…
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                {captureState.status === 'error' ? 'Reintentar captura' : 'Capturar página'}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
