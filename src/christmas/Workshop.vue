<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { drawCard } from './card'
import { blankOrExample, height, sides, targets, width } from './tree'
import type { Bubble } from './tree'

const rows = ref(blankOrExample())
const signature = ref('愿每个冬天都有你')
const canvas = ref<HTMLCanvasElement>()
const preview = ref<HTMLDialogElement>()
const image = ref('')
const layout = ref<Bubble[][]>([])
const failure = ref('')
const ready = computed(() => layout.value.length === targets.length && !firstProblem.value)
const firstProblem = computed(() => {
  for (const [i, pair] of layout.value.entries()) {
    const j = pair.findIndex(bubble => !!bubble.problem)
    if (j >= 0) return { i, j, message: `第 ${i + 1} 行${sides[j]}侧：${pair[j].problem}` }
  }
})

function render() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) {
    failure.value = '此浏览器无法绘制贺卡，请在系统浏览器中打开。'
    return
  }
  layout.value = drawCard(ctx, rows.value, signature.value)
  failure.value = ''
}

onMounted(render)
watch([rows, signature], render, { deep: true })

function replace(blank: boolean) {
  if (!window.confirm(blank ? '清空全部对话和落款？' : '将用示例替换当前对话和落款，继续吗？')) return
  rows.value = blankOrExample(blank)
  signature.value = blank ? '' : '愿每个冬天都有你'
  document.getElementById('line-0-0')?.focus()
}

function openCard() {
  if (firstProblem.value) {
    const { i, j } = firstProblem.value
    document.getElementById(`line-${i}-${j}`)?.focus()
    return
  }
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
        <button class="zoom" type="button" aria-label="查看高清贺图" @click="openCard">
          <canvas ref="canvas" :width="width" :height="height" aria-label="对话树实时预览"></canvas>
        </button>
        <div class="actions">
          <a class="edit-link" href="#editor">编辑对话 ↓</a>
          <button type="button" class="gold" @click="openCard">{{ firstProblem ? '查看待修改处' : '预览并保存贺图' }}
            <span aria-hidden="true">{{ firstProblem ? '→' : '↓' }}</span>
          </button>
          <p aria-live="polite" :class="{ warning: firstProblem || failure }">
            {{ failure || firstProblem?.message || '1080 × 1920 · PNG' }}
          </p>
        </div>
      </section>

      <section id="editor" class="editor" aria-labelledby="editor-title">
        <div class="tools">
          <h2 id="editor-title">经典对话树</h2>
          <button class="text" type="button" @click="replace(false)">恢复示例</button>
          <button class="text" type="button" @click="replace(true)">清空</button>
        </div>
        <p class="guide">中间是建议字数，可多写一两个字。最后两行是树干。</p>
        <div class="labels" aria-hidden="true"><span>左边的话</span><span>右边的回应</span></div>
        <div v-for="(target, i) in targets" :key="i" class="pair" :class="{ trunk: i === 10 }">
          <div v-for="(side, j) in sides" :key="side" class="field">
            <textarea :id="`line-${i}-${j}`" v-model="rows[i][j]" autocomplete="off" rows="1"
              :class="{ long: rows[i][j].length >= 7 }"
              :aria-label="`第 ${i + 1} 行${side}侧，建议 ${target} 字`"
              :aria-invalid="!!layout[i]?.[j].problem" :aria-describedby="`tip-${i}-${j}`"
              :placeholder="`${target} 字`"></textarea>
            <small :id="`tip-${i}-${j}`">{{ layout[i]?.[j].problem }}</small>
          </div>
          <span class="count" aria-hidden="true">{{ target }}</span>
        </div>
        <label class="signature">树下寄语或落款
          <input v-model="signature" placeholder="选填，最多 14 字" maxlength="14">
        </label>
        <p class="privacy">文字只在本页处理，离开前请保存贺图。</p>
      </section>
    </div>
  </main>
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
