import './gift.css'
import idle from './art/idle.png'
import happy from './art/happy.png'
import blink from './art/blink.png'
import { glow, village } from './village'
import { box, lid, hat, star } from './props'
import { motion, duration, clamp, smooth } from './motion'

const villageCanvas = document.querySelector<HTMLCanvasElement>('#village')!
const stage = document.querySelector<HTMLCanvasElement>('#stage')!
const button = document.querySelector<HTMLButtonElement>('#open')!
const caption = button.querySelector('span')!
const title = document.querySelector('h1')!
const status = document.querySelector('p')!
const background = villageCanvas.getContext('2d')!
const c = stage.getContext('2d')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const faces = {idle:new Image(), happy:new Image(), blink:new Image()}
let scenery: ReturnType<typeof village>
let phase: 'loading' | 'waiting' | 'opening' | 'done' | 'error' = 'loading'
let start = 0
let frame = 0

function resize() {
  const unit = stage.clientHeight / 400
  scenery = village(villageCanvas.clientWidth, villageCanvas.clientHeight, unit)
  villageCanvas.width = scenery.layer.width
  villageCanvas.height = scenery.layer.height
  const density = Math.min(2, devicePixelRatio * stage.clientWidth / 480)
  stage.width = Math.round(480*density)
  stage.height = Math.round(800*density)
  c.setTransform(stage.width/480,0,0,stage.height/800,0,0)
  c.imageSmoothingEnabled=false
  redraw()
}

function shadow(x: number,y: number,w: number,h: number) {
  c.fillStyle='#4951884a'
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,2*Math.PI)
  c.fill()
}

function sparkle(x: number,y: number,r: number,color: string) {
  c.fillStyle=color
  c.fillRect(x-r,y-r*.16,r*2,r*.32)
  c.fillRect(x-r*.16,y-r,r*.32,r*2)
  c.fillRect(x-r*.4,y-r*.4,r*.8,r*.8)
}

function snow(seconds: number) {
  const w=villageCanvas.width, h=villageCanvas.height
  background.drawImage(scenery.layer,0,0)
  for (const [x,y] of scenery.lights) {
    const pulse = .5+.5*Math.sin(seconds*2.6+x)
    if (pulse>.5) glow(background,x,y,7,'#ffdc7f60')
  }
  for(let i=0;i<Math.min(300,w*.45);i++){
    const size=i%6 ? 1 : 2
    const x=(i*137.5+5*Math.sin(seconds*.8+i)+w)%w
    const y=(seconds*(8+(i%13))+i*89.8)%h
    background.fillStyle=i%3 ? '#ffffff8a':'#fffef4eb'
    background.fillRect(Math.floor(x),Math.floor(y),size,size)
  }
}

function burst(ms: number,x: number,y: number,force: number) {
  if(ms<0 || ms>1450)return
  for(let i=0;i<38;i++) {
    const f=clamp(ms/(930+(i%7)*85))
    const speed=(i%9+8)*force
    const dx=Math.cos(i*2.4)*speed*f
    const dy=-Math.abs(Math.sin(i*2.4))*speed*f+force*9*f*f
    sparkle(x+dx,y+dy,(1-f)*((i%6)+4),['#ffe575','#fffce5','#ff8796'][i%3])
  }
}

function paint(ms: number,seconds: number) {
  const still=reduced.matches
  const m=motion(ms)
  const breath=still ? 0 : 2.4*Math.sin(seconds*2.25)
  const blinkNow=phase==='waiting' && !still && seconds%3.7<.14
  const face=blinkNow ? 'blink' : m.face
  const offset=breath-m.jump+(still?0:5*Math.sin(Math.PI*clamp((ms-540)/520)))
  c.clearRect(0,0,480,800)
  shadow(240,534,100-m.jump*.38,13)
  c.save()
  c.translate(240,536+offset)
  c.rotate(still?0:Math.sin(seconds*1.8)*.012 + .055*Math.sin(m.jump/25*Math.PI*.5))
  c.scale(.5,.5)
  c.translate(-256,-480)
  c.drawImage(faces[face],0,0)
  hat(c)
  c.restore()

  shadow(240,640,88,10)
  if(ms>1530) shadow(240+m.lidX,629,54*smooth((ms-1530)/400),8)
  const wiggle = phase==='waiting' ? Math.max(0,Math.sin(seconds*2))**8*Math.sin(seconds*12)*.06
    : Math.sin(ms*.034)*.125*Math.sin(Math.PI*clamp(ms/920))
  c.save()
  c.translate(240,639)
  c.rotate(still?0:wiggle)
  c.translate(0,-87)
  box(c,m.open)
  c.save()
  c.translate(m.lidX,m.lidY)
  c.rotate(m.lidAngle)
  c.scale(m.lidSize,m.lidSize)
  lid(c,smooth((ms-380)/520))
  c.restore()
  c.restore()

  if(phase==='waiting'){
    for(let i=0;i<5;i++) {
      const r=4+3.5*Math.sin(seconds*3+i)
      sparkle(240+(i%2?1:-1)*(82+i*5),508+i*21,r,'#fff6ad')
    }
  }
  if(m.open){
    const light=clamp((ms-890)/190)*(1-smooth((ms-1710)/910))
    c.globalAlpha=light
    glow(c,240,543,119,'#ffdb64')
    glow(c,240,547,64,'#fffbe4')
    c.globalAlpha=1
    burst(ms-955,240,530,11)
    burst(ms-3210,276,246,8)
  }
  if(m.scale>0) {
    for(let i=1;i<=17 && ms<3650;i++) {
      const past=motion(ms-30*i)
      const r=(1-i/18)*6*past.scale*(1-smooth((ms-3020)/570))
      sparkle(240+past.x+13*Math.sin(i*7),past.y+16*Math.cos(i*3),r,i%2?'#fffac7':'#ffcf55')
    }
    c.save()
    c.translate(240+m.x,m.y+breath)
    c.rotate(m.angle+(still?0:.06*Math.cos(seconds*3)))
    c.scale(m.scale,m.scale)
    glow(c,0,0,74,'#ffd75bca')
    star(c)
    c.restore()
  }
}

function draw(now: number) {
  const still = reduced.matches
  const seconds=still ? 1 : now/1000
  snow(seconds)
  const ms = phase==='done' ? duration : phase==='opening' ? (still?duration:now-start) : 0
  if(phase==='opening' && ms>=3270 && title.textContent!=='圣诞快乐！') {
    title.textContent='圣诞快乐！'
    status.textContent='小芙送你一颗小星星'
  }
  if(phase==='opening' && ms>=duration){
    phase='done'
    status.textContent='愿你每天都有小小的开心 ✦'
    caption.textContent='再拆一次'
    button.disabled=false
    button.classList.remove('playing')
  }
  if(phase!=='loading' && phase!=='error') paint(ms,seconds)
  if(!still && !document.hidden) frame=requestAnimationFrame(draw)
}
function redraw(){
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(draw)
}
async function load() {
  phase='loading'
  button.disabled=true
  try {
    await Promise.all(Object.entries({idle,happy,blink}).map(async ([key,url])=>{
      const img=faces[key as keyof typeof faces]
      img.src=url
      await img.decode()
    }))
    phase='waiting'
    caption.textContent='拆开礼物'
    button.disabled=false
    redraw()
  } catch {
    phase='error'
    caption.textContent='重新加载'
    button.disabled=false
  }
}

button.addEventListener('click',()=>{
  if (phase==='error') return void load()
  if(phase!=='waiting' && phase!=='done') return
  phase='opening'
  title.textContent='小芙的圣诞礼物'
  status.textContent='嘘，礼盒里有动静…'
  button.disabled=true
  button.classList.add('playing')
  start=performance.now()
  redraw()
})
document.addEventListener('visibilitychange',redraw)
reduced.addEventListener('change',redraw)
window.addEventListener('resize',resize)
resize()
void load()
