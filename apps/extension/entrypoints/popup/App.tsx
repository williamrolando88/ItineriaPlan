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
  Info,
  Layers,
  Loader2,
  Send,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import { sendCapture, testConnection, type CaptureResponse } from '@/src/lib/api'
import {
  addPageToDraft,
  captureTabHtml,
  clearDraft,
  DRAFT_STORAGE_KEY,
  loadDraft,
  removePageFromDraft,
  syncBadge,
  type CaptureDraft,
} from '@/src/lib/draft'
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

type ActionState =
  | { status: 'idle' }
  | { status: 'capturing' }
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

function getHostname(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

function formatKb(html: string): string {
  return `${(new TextEncoder().encode(html).length / 1024).toFixed(1)} KB`
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<'main' | 'settings'>('main')
  const [settings, setSettings] = useState<ExtensionSettings>({
    studioUrl: DEFAULT_STUDIO_URL,
    apiKey: '',
  })
  const [tab, setTab] = useState<TabInfo | null>(null)
  const [draft, setDraft] = useState<CaptureDraft | null>(null)
  const [shortcut, setShortcut] = useState<string>('Alt+Shift+C')

  const [formUrl, setFormUrl] = useState(DEFAULT_STUDIO_URL)
  const [formKey, setFormKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'ok' | 'error'
    text: string
  } | null>(null)

  const [actionState, setActionState] = useState<ActionState>({ status: 'idle' })

  useEffect(() => {
    void (async () => {
      const [loaded, tabs, loadedDraft, commands] = await Promise.all([
        loadSettings(),
        browser.tabs.query({ active: true, currentWindow: true }),
        loadDraft(),
        browser.commands?.getAll?.().catch(() => []) ?? Promise.resolve([]),
      ])
      setSettings(loaded)
      setFormUrl(loaded.studioUrl)
      setFormKey(loaded.apiKey)
      setTab(parseTabInfo(tabs[0]))
      setDraft(loadedDraft)
      void syncBadge(loadedDraft?.pages.length ?? 0)

      const captureCmd = commands.find((c) => c.name === 'capture-to-group')
      if (captureCmd?.shortcut) {
        setShortcut(captureCmd.shortcut)
      }

      if (!loaded.apiKey) {
        setView('settings')
      }
      setLoading(false)
    })()

    const onStorageChange = (
      changes: Record<string, { newValue?: unknown }>,
      areaName: string
    ) => {
      if (areaName !== 'local' || !(DRAFT_STORAGE_KEY in changes)) return
      void loadDraft().then(setDraft)
    }

    browser.storage.onChanged.addListener(onStorageChange)
    return () => browser.storage.onChanged.removeListener(onStorageChange)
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

  async function handleCaptureAndGroup() {
    if (!tab?.isCapturable) return
    setActionState({ status: 'capturing' })

    try {
      const payload = await captureTabHtml(tab.id)
      if (!payload) {
        setActionState({
          status: 'error',
          message: 'No se pudo leer el contenido de la pestaña.',
        })
        return
      }

      const nextDraft = await addPageToDraft(payload, 'LODGING')
      setDraft(nextDraft)
      setActionState({ status: 'idle' })
    } catch {
      setActionState({
        status: 'error',
        message: 'No se pudo capturar o guardar la página en el grupo.',
      })
    }
  }

  async function handleCaptureAndSend() {
    if (!tab?.isCapturable) return
    setActionState({ status: 'sending' })

    try {
      const payload = await captureTabHtml(tab.id)
      if (!payload) {
        setActionState({
          status: 'error',
          message: 'No se pudo leer el contenido de la pestaña.',
        })
        return
      }

      const res = await sendCapture(settings, {
        captureType: 'LODGING',
        pages: [payload],
      })
      if (!res.ok) {
        setActionState({ status: 'error', message: res.error })
        return
      }

      setActionState({ status: 'success', result: res.data })
    } catch {
      setActionState({
        status: 'error',
        message: 'No se pudo acceder a la pestaña actual.',
      })
    }
  }

  async function handleSendGroup() {
    if (!draft || draft.pages.length === 0) return
    setActionState({ status: 'sending' })

    const res = await sendCapture(settings, {
      captureType: draft.captureType,
      pages: draft.pages,
    })
    if (!res.ok) {
      setActionState({ status: 'error', message: res.error })
      return
    }

    await clearDraft()
    setDraft(null)
    setActionState({ status: 'success', result: res.data })
  }

  async function handleRemovePage(index: number) {
    const next = await removePageFromDraft(index)
    setDraft(next)
    setActionState({ status: 'idle' })
  }

  async function handleDiscardGroup() {
    await clearDraft()
    setDraft(null)
    setActionState({ status: 'idle' })
  }

  const isBusy = actionState.status === 'capturing' || actionState.status === 'sending'
  const isGrouping = Boolean(draft && draft.pages.length > 0)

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

          {actionState.status === 'success' && (
            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <div className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {actionState.result.pagesCount > 1
                    ? `¡${actionState.result.pagesCount} páginas enviadas!`
                    : '¡Página capturada!'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Proveedor: {actionState.result.provider} ·{' '}
                {(actionState.result.htmlBytes / 1024).toFixed(1)} KB
              </p>
              <button
                type="button"
                onClick={() =>
                  void browser.tabs.create({ url: actionState.result.studioCaptureUrl })
                }
                className="inline-flex items-center gap-1 font-medium text-emerald-900 underline"
              >
                Ver en Studio <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          )}

          {actionState.status === 'error' && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{actionState.message}</span>
            </div>
          )}

          {isGrouping && draft ? (
            <div className="space-y-2.5">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-emerald-900">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Grupo en curso ({draft.pages.length})
                  </span>
                </div>
                <ul className="space-y-1">
                  {draft.pages.map((page, index) => (
                    <li
                      key={`${page.capturedAt}-${index}`}
                      className="flex items-center justify-between gap-2 rounded border border-emerald-200/80 bg-white px-2 py-1.5 text-[11px]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-zinc-900">
                          {index + 1}. {page.pageTitle || getHostname(page.url)}
                        </p>
                        <p className="truncate text-[10px] text-zinc-500">
                          {getHostname(page.url)} · {formatKb(page.html)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRemovePage(index)}
                        className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
                        title="Quitar página"
                        aria-label={`Quitar página ${index + 1}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={!tab?.isCapturable || isBusy}
                onClick={() => void handleCaptureAndGroup()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionState.status === 'capturing' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Capturando…
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" /> Capturar y agregar
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSendGroup()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionState.status === 'sending' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando…
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Enviar ({draft.pages.length})
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDiscardGroup()}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Descartar
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                disabled={!tab?.isCapturable || isBusy}
                onClick={() => void handleCaptureAndGroup()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionState.status === 'capturing' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Capturando…
                  </>
                ) : (
                  <>
                    <Layers className="h-4 w-4" /> Capturar y agrupar
                  </>
                )}
              </button>

              <div className="space-y-1">
                <button
                  type="button"
                  disabled={!tab?.isCapturable || isBusy}
                  onClick={() => void handleCaptureAndSend()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionState.status === 'sending' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Enviando…
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Capturar y enviar
                    </>
                  )}
                </button>
                <p className="flex items-start gap-1.5 px-0.5 text-[11px] leading-snug text-zinc-500">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    Solo para páginas que ya muestran toda la información y precio final en una
                    sola vista.
                  </span>
                </p>
              </div>
            </div>
          )}

          <p className="border-t border-zinc-200 pt-2 text-center text-[11px] text-zinc-500">
            Atajo para capturar:{' '}
            <kbd className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-700">
              {shortcut}
            </kbd>
          </p>
        </div>
      )}
    </div>
  )
}
