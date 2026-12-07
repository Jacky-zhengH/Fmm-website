<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

type Visibility = 'private' | 'public'
type Receipt = 'received' | 'pending'
type Verification = 'loading' | 'ready' | 'error'

interface PublicNote {
  id: string
  nickname: string | null
  body: string
  createdAt: string | number
}

interface Turnstile {
  ready(callback: () => void): void
  render(container: HTMLElement, options: {
    sitekey: string
    action: string
    size: 'flexible' | 'compact'
    theme: 'light'
    callback: (token: string) => void
    'expired-callback': () => void
    'error-callback': () => void
  }): string
  reset(widget: string): void
  remove(widget: string): void
}

class ApiError extends Error {
  constructor(readonly status: number, readonly code?: string) {
    super('Guestbook request failed')
  }
}

const nickname = ref('')
const body = ref('')
const visibility = ref<Visibility>('private')
const receipt = ref<Receipt>()
const submitting = ref(false)
const submissionError = ref('')
const configState = ref<'loading' | 'closed' | 'open' | 'error'>('loading')
const verifyContainer = ref<HTMLElement>()
const verification = ref<Verification>('loading')
const token = ref('')
const notes = ref<PublicNote[]>([])
const nextCursor = ref<string | null>(null)
const loadingNotes = ref(false)
const notesError = ref(false)
const requests = new AbortController()
const dateFormat = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium' })

const bodyCount = computed(() => Array.from(body.value).length)
const nicknameInvalid = computed(() => Array.from(nickname.value).length > 40)
const bodyInvalid = computed(() => bodyCount.value > 500)
const canSubmit = computed(() => Boolean(body.value.trim() && !bodyInvalid.value && !nicknameInvalid.value && token.value))

let requestId: string | undefined
let siteKey = ''
let widget: string | undefined
let widgetRevision = 0
let turnstile: Turnstile | undefined
let loadingScript: Promise<Turnstile> | undefined

watch([nickname, body, visibility], () => {
  requestId = undefined
  receipt.value = undefined
  submissionError.value = ''
}, { flush: 'sync' })

function currentTurnstile() {
  return (window as Window & { turnstile?: Turnstile }).turnstile
}

function loadTurnstile() {
  if (loadingScript) return loadingScript
  const api = currentTurnstile()
  if (api) return Promise.resolve(api)
  loadingScript = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 12000)
    function fail() {
      window.clearTimeout(timeout)
      script.remove()
      reject(new Error('Verification script unavailable'))
    }
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => {
      const api = currentTurnstile()
      if (!api) return fail()
      api.ready(() => {
        window.clearTimeout(timeout)
        resolve(api)
      })
    }
    script.onerror = fail
    document.head.append(script)
  }).catch(error => {
    loadingScript = undefined
    throw error
  })
  return loadingScript
}

async function query<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (requests.signal.aborted) abort()
  requests.signal.addEventListener('abort', abort, { once: true })
  const timeout = window.setTimeout(abort, 15000)
  try {
    const response = await fetch(`/api/guestbook/${path}`, { ...init, signal: controller.signal })
    if (!response.headers.get('content-type')?.includes('application/json')) throw new ApiError(response.status)
    const result = await response.json()
    if (!response.ok) throw new ApiError(response.status, result?.error)
    return result as T
  } finally {
    window.clearTimeout(timeout)
    requests.signal.removeEventListener('abort', abort)
  }
}

async function renderVerification() {
  const revision = ++widgetRevision
  const isCurrent = () => revision === widgetRevision && !requests.signal.aborted
  verification.value = 'loading'
  token.value = ''
  try {
    turnstile = await loadTurnstile()
    if (!verifyContainer.value || !isCurrent()) return
    if (widget !== undefined) turnstile.remove(widget)
    widget = undefined
    widget = turnstile.render(verifyContainer.value, {
      sitekey: siteKey,
      action: 'guestbook',
      size: verifyContainer.value.clientWidth < 300 ? 'compact' : 'flexible',
      theme: 'light',
      callback(value) {
        if (!isCurrent()) return
        token.value = value
        verification.value = 'ready'
      },
      'expired-callback'() {
        if (!isCurrent()) return
        token.value = ''
        verification.value = 'loading'
      },
      'error-callback'() {
        if (!isCurrent()) return
        token.value = ''
        verification.value = 'error'
      },
    })
  } catch {
    if (isCurrent()) verification.value = 'error'
  }
}

async function loadConfig() {
  configState.value = 'loading'
  try {
    const config = await query<{ enabled: boolean; siteKey?: string }>('config')
    if (requests.signal.aborted) return
    siteKey = config.siteKey ?? ''
    configState.value = config.enabled && siteKey ? 'open' : 'closed'
    if (configState.value === 'open') {
      await nextTick()
      if (!requests.signal.aborted) void renderVerification()
    }
  } catch {
    if (!requests.signal.aborted) configState.value = 'error'
  }
}

async function loadNotes(cursor?: string) {
  if (loadingNotes.value) return
  loadingNotes.value = true
  notesError.value = false
  try {
    const params = cursor ? `?${new URLSearchParams({ cursor })}` : ''
    const result = await query<{ messages: PublicNote[]; nextCursor: string | null }>(`messages${params}`)
    if (requests.signal.aborted) return
    notes.value = cursor ? [...notes.value, ...result.messages] : result.messages
    nextCursor.value = result.nextCursor
  } catch {
    if (!requests.signal.aborted) notesError.value = true
  } finally {
    if (!requests.signal.aborted) loadingNotes.value = false
  }
}

function submitError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'verification_failed') return '投递验证未通过，请完成新的验证后重试。'
    if (error.code === 'invalid_message' || error.status === 413) return '请检查昵称和留言的长度后重试。'
    if (error.code === 'disabled') return '留言暂时关闭，已保留你写的内容。'
    if (error.status === 429) return '投递太频繁，请稍后再试。'
    if (error.status === 409) return '这条留言的投递记录有冲突。请稍作修改后重试。'
  }
  return '暂时无法确认投递结果。留言仍在，请稍后重试。'
}

async function send() {
  if (submitting.value || !canSubmit.value || configState.value !== 'open') return
  submitting.value = true
  submissionError.value = ''
  try {
    requestId ??= crypto.randomUUID()
    const result = await query<{ status: Receipt }>('messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nickname: nickname.value.trim(),
        body: body.value.trim(),
        visibility: visibility.value,
        requestId,
        turnstileToken: token.value,
      }),
    })
    if (requests.signal.aborted) return
    if (result.status !== 'received' && result.status !== 'pending') throw new Error('Unknown delivery status')
    nickname.value = ''
    body.value = ''
    visibility.value = 'private'
    receipt.value = result.status
  } catch (error) {
    if (!requests.signal.aborted) submissionError.value = submitError(error)
  } finally {
    if (!requests.signal.aborted) {
      submitting.value = false
      token.value = ''
      if (widget !== undefined && turnstile) {
        verification.value = 'loading'
        turnstile.reset(widget)
      }
    }
  }
}

function noteDate(value: PublicNote['createdAt']) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? '' : dateFormat.format(date)
}

onMounted(() => {
  void loadConfig()
  void loadNotes()
})

onUnmounted(() => {
  requests.abort()
  if (widget !== undefined) turnstile?.remove(widget)
})
</script>

<template>
  <section id="guestbook" class="guestbook page-width" aria-labelledby="guestbook-title">
    <div class="guestbook-desk">
      <div class="guestbook-intro">
        <h1 id="guestbook-title">芙芙的<br><em>留言板</em></h1>
        <p>把想对芙芙说的话，留在这里。</p>
        <a class="guestbook-jump" href="#public-notes">看看公开便签 <span aria-hidden="true">↓</span></a>
      </div>

      <section class="clipboard" aria-labelledby="compose-title">
        <div class="clipboard-clip" aria-hidden="true"><i></i></div>
        <div class="clipboard-paper">
          <h2 id="compose-title">写一张便签</h2>
          <form v-if="configState === 'open'" class="guestbook-form" @submit.prevent="send">
            <label for="guestbook-nickname">昵称 <span>选填</span></label>
            <input id="guestbook-nickname" v-model="nickname" :disabled="submitting" :aria-invalid="nicknameInvalid" maxlength="80" autocomplete="nickname" placeholder="留空会署名为匿名">
            <p v-if="nicknameInvalid" class="guestbook-feedback is-error">昵称最多 40 字。</p>

            <label for="guestbook-body">留言 <span :class="{ 'is-error': bodyInvalid }">{{ bodyCount }} / 500</span></label>
            <textarea id="guestbook-body" v-model="body" :disabled="submitting" :aria-invalid="bodyInvalid" rows="4" maxlength="1000" required placeholder="在这里写下想说的话…"></textarea>

            <fieldset :disabled="submitting" class="guestbook-visibility">
              <legend>谁能看到</legend>
              <label>
                <input v-model="visibility" type="radio" name="guestbook-visibility" value="private">
                <span><strong>私下留言</strong><small>仅主播和站长可见</small></span>
              </label>
              <label>
                <input v-model="visibility" type="radio" name="guestbook-visibility" value="public">
                <span><strong>申请公开</strong><small>审核通过后显示在便签板</small></span>
              </label>
            </fieldset>

            <div ref="verifyContainer" class="guestbook-verification"></div>
            <div v-if="verification === 'error'" class="guestbook-feedback is-error" role="alert">
              <p>投递验证暂时不可用。</p>
              <button class="guestbook-retry" type="button" :disabled="submitting" @click="renderVerification">重新加载验证</button>
            </div>
            <p v-else-if="verification === 'loading'" class="guestbook-feedback" role="status">正在准备投递验证…</p>

            <button class="guestbook-submit" type="submit" :disabled="submitting || !canSubmit">
              {{ submitting ? '正在投递…' : '投递留言' }} <span aria-hidden="true">↗</span>
            </button>
            <p v-if="receipt" class="guestbook-feedback is-success" role="status">{{ receipt === 'received' ? '已投递给主播和站长。' : '已投递，等待公开审核。' }}</p>
            <p v-if="submissionError" class="guestbook-feedback is-error" role="alert">{{ submissionError }}</p>
          </form>
          <div v-else class="clipboard-status">
            <p v-if="configState === 'loading'" role="status">正在打开留言夹…</p>
            <template v-else-if="configState === 'error'">
              <p role="status">暂时无法打开留言夹。</p>
              <button class="guestbook-retry" type="button" @click="loadConfig">重新加载</button>
            </template>
            <p v-else>留言暂未开放。</p>
          </div>
        </div>
      </section>
    </div>

    <section id="public-notes" class="public-notes" aria-labelledby="notes-title" :aria-busy="loadingNotes">
      <h2 id="notes-title">公开便签</h2>
      <ul v-if="notes.length" class="note-grid">
        <li v-for="note in notes" :key="note.id" class="guest-note">
          <p>{{ note.body }}</p>
          <footer><span>{{ note.nickname || '匿名' }}</span><time v-if="noteDate(note.createdAt)" :datetime="String(note.createdAt)">{{ noteDate(note.createdAt) }}</time></footer>
        </li>
      </ul>
      <p v-else-if="loadingNotes" class="notes-status" role="status">正在取下便签…</p>
      <p v-else-if="!notesError" class="notes-status">这里还没有公开便签。</p>
      <p v-if="notesError" class="notes-status" role="status">暂时无法加载公开便签。</p>
      <button v-if="notesError || nextCursor" class="note-more" type="button" :disabled="loadingNotes" @click="loadNotes(nextCursor || undefined)">
        {{ loadingNotes ? '正在加载…' : notesError ? '重试' : '查看更多便签' }}
      </button>
    </section>
  </section>
</template>
