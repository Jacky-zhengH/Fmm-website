<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { drawCard, measureInk, styles } from './card'
import { readAvatar, type Author } from './personal'
import { formats, groups, parseDialogue, recommend, transfer } from './formats'
import { count, height, sides, width, type Bubble } from './tree'

const format = shallowRef(formats[0])
const style = shallowRef(styles[0])
const rows = ref(format.value.lines.map(pair => pair.slice()))
const signature = ref(format.value.note)
const authors = ref<Author[]>(sides.map(() => ({ name: '' })))
const ribbon = ref(false)
const gift = ref(false)
const loading = ref([false, false])
const photoErrors = ref(['', ''])
const invalidName = computed(() => authors.value.findIndex(a => count(a.name) > 6))
const personalError = computed(() => invalidName.value < 0 ? '' : sides[invalidName.value] + '侧署名最多 6 字')
const busy = computed(() => loading.value.some(Boolean))

async function choosePhoto(event: Event, index: number) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  loading.value[index] = true
  photoErrors.value[index] = ''
  try {
    authors.value[index].photo = await readAvatar(file)
  } catch (error) {
    photoErrors.value[index] = error instanceof Error ? error.message : '图片读取失败'
  } finally {
    loading.value[index] = false
  }
}
const wide = ref(100)
const tall = ref(100)
const canvas = ref<HTMLCanvasElement>()
const preview = ref<HTMLDialogElement>()
const chooser = ref<HTMLDialogElement>()
const candidate = shallowRef(format.value)
const group = ref(0)
const keeping = ref(false)
const paste = ref<HTMLDialogElement>()
const draft = ref('')
const parseError = ref('')
const image = ref('')
const layout = ref<Bubble[][]>([])
const failure = ref('')
const background = shallowRef<HTMLImageElement>()
const noteError = computed(() => count(signature.value) > 14 ? '寄语最多 14 字，请稍微写短一些' : '')
const ready = computed(() => !!background.value && layout.value.length === rows.value.length &&
  !busy.value && !personalError.value && !firstProblem.value && !noteError.value)
const firstProblem = computed(() => {
  for (const [i, pair] of layout.value.entries()) {
    const j = pair.findIndex(bubble => !!bubble.problem)
    if (j >= 0) return { i, j, message: '第 ' + (i + 1) + ' 行' + sides[j] + '侧：' + pair[j].problem }
  }
})

async function loadArt() {
  const selected = style.value
  background.value = undefined
  failure.value = ''
  const img = new Image()
  img.src = selected.art
  try {
    await img.decode()
    if (selected === style.value) background.value = img
  } catch {
    if (selected === style.value) failure.value = '信纸加载失败，点击重试'
  }
}
function render() {
  if (!background.value) return
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) {
    failure.value = '此浏览器无法绘制贺卡，请在系统浏览器中打开。'
    return
  }
  layout.value = drawCard(ctx, background.value, style.value, rows.value, format.value.pairs,
    noteError.value ? '寄语过长' : signature.value, wide.value / 100, tall.value / 100, authors.value, ribbon.value, gift.value)
  failure.value = ''
}

onMounted(loadArt)
watch(style, loadArt)
watch([background, rows, signature, wide, tall, authors, ribbon, gift], render, { deep: true })

const personal = computed(() => signature.value !== format.value.note ||
  rows.value.some((row, i) => row.some((s, j) => s !== format.value.lines[i][j])))
function replace(blank: boolean) {
  if (!window.confirm(blank ? '清空全部对话和落款？' : '将用示例替换当前对话和落款，继续吗？')) return
  rows.value = format.value.lines.map(pair => blank ? ['', ''] : pair.slice())
  signature.value = blank ? '' : format.value.note
  document.getElementById('line-0-0')?.focus()
}

const trial = ref<HTMLCanvasElement>()
const carried = computed(() => transfer(rows.value, candidate.value))
const warning = ref('')
function openFormats() {
  candidate.value = format.value
  group.value = format.value.group
  keeping.value = personal.value
  chooser.value?.showModal()
  drawTrial()
}
function drawTrial() {
  const ctx = trial.value?.getContext('2d')
  if (!ctx || !background.value || !chooser.value?.open) return
  const content = keeping.value && carried.value
  const f = candidate.value
  const result = drawCard(ctx, background.value, style.value, content || f.lines,
    f.pairs, content ? (noteError.value ? '寄语过长' : signature.value) : f.note,
    wide.value / 100, tall.value / 100, authors.value, ribbon.value, gift.value)
  const problems = result.flat().filter(b => b.problem).length
  warning.value = keeping.value && !content ? '新树冠放不下原话，暂展示示例。请换更长的格式。'
    : problems ? '有 ' + problems + ' 个气泡待调整，原文会保留在输入框里。' : ''
}
watch([candidate, keeping, background, authors], drawTrial, { deep: true })

function confirmReplace() {
  return !personal.value || window.confirm('将替换正在编辑的对话，请确认已保存需要的内容。')
}
function applyFormat() {
  if (keeping.value ? !carried.value : !confirmReplace()) return
  format.value = candidate.value
  rows.value = keeping.value ? carried.value! : format.value.lines.map(pair => pair.slice())
  if (!keeping.value) signature.value = format.value.note
  chooser.value?.close()
  seeCard()
}
function seeCard() {
  if (window.matchMedia('(max-width: 780px)').matches) canvas.value?.scrollIntoView({ block: 'center' })
}
async function arrange() {
  const ctx = canvas.value?.getContext('2d')
  const parsed = parseDialogue(draft.value)
  if (!ctx || !parsed.rows) {
    parseError.value = parsed.error || '请切换浏览器重试'
    return
  }
  const match = recommend(parsed.rows, measureInk(ctx), wide.value / 100)
  if (!match) {
    parseError.value = '最多容纳 12 轮对话，请分成两张卡片。'
    return
  }
  if (!confirmReplace()) return
  format.value = match.format
  rows.value = match.rows
  paste.value?.close()
  await nextTick()
  seeCard()
}

function openCard() {
  if (failure.value) return loadArt()
  if (personalError.value) {
    const input = document.getElementById('author-' + invalidName.value)
    const panel = input?.closest('details')
    if (panel) panel.open = true
    return input?.focus()
  }
  if (firstProblem.value) {
    const { i, j } = firstProblem.value
    document.getElementById('line-' + i + '-' + j)?.focus()
    return
  }
  if (noteError.value) return document.getElementById('signature')?.focus()
  if (!canvas.value || !ready.value) return
  try {
    image.value = canvas.value.toDataURL('image/png')
    preview.value?.showModal()
  } catch {
    failure.value = '暂时无法生成图片，请在系统浏览器里重试。'
  }
}
</script>

<template>
  <header class="bar">
    <a class="wordmark" href="/">Midnight Letters<small>深夜来信</small></a>
    <nav><a href="/">← 返回首页</a></nav>
  </header>
  <main>
    <div class="heading">
      <span class="eyebrow" lang="en">Christmas Post Office</span>
      <h1>圣诞贺卡工坊</h1>
      <p>一人一句，把你们的故事拼成一棵圣诞树。</p>
    </div>
    <div class="workbench">
      <section class="proof" aria-label="贺卡预览">
        <button class="zoom" :class="{ loading: !background }" type="button" aria-label="查看高清贺图" @click="openCard">
          <canvas ref="canvas" :width="width" :height="height" aria-label="对话树实时预览"></canvas>
        </button>
        <div class="actions">
          <a class="edit-link" href="#editor">编辑对话 ↓</a>
          <button type="button" class="gold" :disabled="busy || (!background && !failure)" @click="openCard">{{ failure ? '重试' : busy ? '读取头像中' : !background ? '加载信纸中' : !ready ? '查看待修改处' : '预览并保存贺图' }}
            <span aria-hidden="true">{{ !ready ? '→' : '↓' }}</span>
          </button>
          <p aria-live="polite" :class="{ warning: personalError || firstProblem || noteError || failure }">
            {{ failure || personalError || firstProblem?.message || noteError || '1080 × 1920 · PNG' }}
          </p>
        </div>
      </section>

      <section id="editor" class="editor" aria-labelledby="editor-title">
        <div class="tools">
          <h2 id="editor-title">{{ format.name }}</h2>
          <button class="change" :disabled="!background" @click="openFormats">换格式 · 12 款 ↗</button>
        </div>
        <p class="guide">{{ groups[format.group] }} · {{ rows.length - 2 }} 层树冠 ＋ 2 层树干</p>
        <div v-for="simple in [false, true]" :key="String(simple)" class="styles" :aria-label="simple ? '简约信纸' : '插画信纸'">
          <span>{{ simple ? '简约信纸' : '插画信纸' }}</span>
          <button v-for="s in styles.filter(item => !!item.simple === simple)" :key="s.name" :aria-pressed="style === s" @click="style = s">
            <img :src="s.art" alt="">{{ s.name }}
          </button>
        </div>
        <label class="ribbon"><input type="checkbox" v-model="ribbon">半透明绕树丝带</label>
        <div class="gift">
          <label><input type="checkbox" v-model="gift">附上小芙的圣诞邮票</label>
          <a href="/christmas/2026/" target="_blank" rel="noopener">预览礼物 ↗</a>
        </div>
        <p v-if="gift" class="gift-info">扫码可拆礼物。所有邮票都通往同一个动画，二维码不含你的对话和头像。</p>
        <details class="people">
          <summary>左右署名与头像 · 选填</summary>
          <div class="authors">
            <div v-for="(author, j) in authors" :key="j">
              <label :for="'author-' + j">{{ sides[j] }}侧署名</label>
              <input :id="'author-' + j" v-model="author.name" placeholder="最多 6 字" :aria-invalid="invalidName === j">
              <label class="photo">
                <img v-if="author.photo" :src="author.photo.src" alt="">
                <span>{{ loading[j] ? '读取中' : author.photo ? '换头像' : '＋ 添加头像' }}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" :disabled="loading[j]"
                  :aria-label="sides[j] + '侧头像'" @change="choosePhoto($event, j)">
              </label>
              <button v-if="author.photo" class="text" :disabled="loading[j]"
                @click="author.photo = undefined; photoErrors[j] = ''">移除头像</button>
              <p class="warning" role="alert">{{ photoErrors[j] }}</p>
            </div>
          </div>
          <p>头像居中裁成圆形，只在本机处理。换信纸和对话时保留双方署名与头像。</p>
        </details>
        <details>
          <summary>微调树形</summary>
          <label>宽度<input type="range" min="92" max="108" v-model.number="wide">{{ wide }}%</label>
          <label>高度<input type="range" min="88" max="102" v-model.number="tall">{{ tall }}%</label>
          <button class="text" @click="wide = tall = 100">重置尺寸</button>
        </details>
        <div class="tools writing">
          <button class="text" @click="paste?.showModal()">粘贴对话</button>
          <button class="text" type="button" @click="replace(false)">恢复示例</button>
          <button class="text" type="button" @click="replace(true)">清空</button>
        </div>
        <p class="guide">按建议字数改写，每格可多写一两字。末两行为树干。</p>
        <div class="labels" aria-hidden="true"><span>左边的话</span><span>右边的回应</span></div>
        <div v-for="(target, i) in format.pairs" :key="i" class="pair" :class="{ trunk: i === rows.length - 2 }">
          <div v-for="(side, j) in sides" :key="side" class="field">
            <textarea :id="`line-${i}-${j}`" v-model="rows[i][j]" autocomplete="off" rows="1"
              :class="{ long: rows[i][j].length >= 7 }"
              :aria-label="`第 ${i + 1} 行${side}侧，建议 ${target[j]} 字`"
              :aria-invalid="!!layout[i]?.[j].problem" :aria-describedby="`tip-${i}-${j}`"
              :placeholder="`${target[j]} 字`"></textarea>
            <small :id="`tip-${i}-${j}`">{{ layout[i]?.[j].problem }}</small>
          </div>
          <span class="count" aria-hidden="true">{{ target[0] === target[1] ? target[0] : target.join('/') }}</span>
        </div>
        <label class="signature">树下寄语或落款
          <input id="signature" v-model="signature" placeholder="选填，最多 14 字" :aria-invalid="!!noteError">
        </label>
        <p v-if="noteError" class="warning">{{ noteError }}</p>
        <p class="privacy">文字只在本页处理，离开前请保存贺图。</p>
      </section>
    </div>
  </main>
  <dialog class="chooser" ref="chooser" aria-label="挑选字数格式">
    <div class="save">
      <button class="text" @click="chooser?.close()">← 取消</button>
      <button class="gold" :disabled="keeping && !carried" @click="applyFormat">使用此格式</button>
    </div>
    <div class="choices">
      <button v-for="(name, n) in groups" :key="name" :aria-pressed="group === n"
        @click="group = n; candidate = formats.find(f => f.group === n)!">{{ name }}</button>
    </div>
    <div class="options">
      <button v-for="f in formats.filter(f => f.group === group)" :key="f.name"
        :aria-pressed="candidate === f" @click="candidate = f">
        <svg viewBox="0 0 120 96" aria-hidden="true">
          <g v-for="([a,b], i) in f.pairs" :key="i" :transform="'translate(0 '+(i*88/(f.pairs.length-1))+')'">
            <rect :x="54-a*5" :width="4+a*5" height="6" rx="2" fill="#ade18e"/>
            <rect x="62" :width="4+b*5" height="6" rx="2" fill="#fff6e3"/>
          </g>
        </svg>{{ f.name }}
      </button>
    </div>
    <div class="trial">
      <canvas ref="trial" :width="width" :height="height" aria-label="试排贺卡"></canvas>
      <div>
        <h2>{{ candidate.name }}</h2>
        <p v-for="(side, j) in sides" :key="side">{{ side }} · {{ candidate.pairs.map(p => p[j]).join(' ') }}</p>
        <label><input type="radio" v-model="keeping" :value="true">保留我的话</label>
        <label><input type="radio" v-model="keeping" :value="false">用这款示例</label>
        <p class="warning" aria-live="polite">{{ warning }}</p>
      </div>
    </div>
  </dialog>
  <dialog ref="paste" aria-label="自由输入">
    <div class="save">
      <button class="text" @click="paste?.close()">← 取消</button>
      <button class="gold" @click="arrange">自动排版</button>
    </div>
    <p>一行一轮，用「｜」隔开左右。也可以每句换行，两句一组。建议 6 至 12 轮，最后两轮各写两个字。</p>
    <textarea class="bulk" aria-label="粘贴对话" v-model="draft" @input="parseError = ''"
      placeholder="喂｜嗯&#10;在吗｜在呀&#10;下雪啦｜真的诶"></textarea>
    <p class="warning" aria-live="polite">{{ parseError }}</p>
  </dialog>
  <dialog ref="preview" aria-label="保存高清贺图" @close="image = ''">
    <template v-if="image">
      <div class="save">
        <button type="button" class="text" @click="preview?.close()">← 继续编辑</button>
        <a class="gold" :href="image" download="christmas-tree.png">下载 PNG ↓</a>
      </div>
      <p>在微信中可长按下方图片保存。</p>
      <img :src="image" alt="完整的圣诞对话树贺图" :width="width" :height="height">
    </template>
  </dialog>
</template>
