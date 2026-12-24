type Pen = CanvasRenderingContext2D
const outline='#712f46', gold='#ffcf59', honey='#d98139', cream='#fff2b9'
function block(c: Pen,x: number,y: number,w: number,h: number,ink: string) {
  c.fillStyle=ink
  c.fillRect(x,y,w,h)
}

// Small offset cap on the right of the forelock. Coordinates follow the sprite.
export function hat(c: Pen) {
  c.save()
  c.translate(315,64)
  c.rotate(.235)
  c.scale(5,5)
  const row=(x:number,y:number,w:number,h:number,color:string)=>block(c,x,y,w,h,color)
  for(let i=0;i<21;i++){
    const x=Math.floor(5-i*.96), w=Math.floor(9+i*1.07)
    row(x-1,i-23,w+2,2,outline)
    if(i){
      row(x,i-23,w,1.5,'#cc2542')
      row(x,i-23,Math.max(2,Math.floor(w*.64)),1.5,'#f84a51')
      row(x+2,i-23,2,1.5,'#ff8273')
    }
  }
  row(13,-22,5,4,outline)
  row(15,-20,6,6,outline)
  row(12,-21,4,3,'#ff685c')
  row(14,-19,5,3,'#eb3643')
  row(17,-16,3,3,'#b42343')
  row(-17,-4,34,9,outline)
  row(-15,-6,30,13,outline)
  row(-16,-3,32,7,'#ffcfc1')
  row(-14,-5,28,10,'#ffe8dd')
  row(-13,-4,24,7,'#fffaf1')
  row(-16,-1,6,3,'#fffaf1')
  row(8,2,6,3,'#f6ccbf')
  row(14,-15,12,8,outline)
  row(16,-17,8,12,outline)
  row(15,-14,10,6,'#ffe2d4')
  row(17,-16,6,10,'#ffe2d4')
  row(17,-15,5,6,'#fffaf1')
  row(16,-13,3,3,'#fffaf1')
  row(-2,-16,2,7,cream)
  row(-4,-14,6,2,cream)
  c.restore()
}

export function star(c: Pen) {
  c.save()
  c.scale(2,2)
  const shape=new Path2D('M0 -17L5 -6L17 -5L8 3L11 15L0 9L-11 15L-8 3L-17 -5L-5 -6Z')
  c.lineJoin='round'
  c.lineWidth=3
  c.strokeStyle='#b36731'
  c.stroke(shape)
  c.fillStyle=gold
  c.fill(shape)
  c.fillStyle='#ed9b34'
  c.fill(new Path2D('M0 0V-17L5 -6ZM0 0L17 -5L8 3ZM0 0L11 15L0 9ZM0 0L-11 15L-8 3ZM0 0L-17 -5L-5 -6Z'))
  c.fillStyle='#fff5ba'
  c.fill(new Path2D('M0 -17L-5 -6L0 0ZM0 0L5 -6L17 -5Z'))
  block(c,-1,-5,2,10,'#fffef2')
  block(c,-4,-1,8,2,'#fffef2')
  c.restore()
}

export function box(c: Pen, open: boolean) {
  c.save()
  c.scale(3,3)
  block(c,-22,0,44,29,outline)
  block(c,-21,1,42,26,'#ab203e')
  block(c,-20,2,38,23,'#eb374a')
  block(c,-20,3,2,21,'#ff7968')
  for(const x of [-15,-9,9,15]) {
    for(const y of [8,16,22]) block(c,x,y,1,1,'#ffad82')
  }
  block(c,-5,1,10,27,honey)
  block(c,-4,1,7,25,gold)
  block(c,-3,1,2,25,cream)
  block(c,-21,1,42,3,'#69163460')
  if(open) {
    block(c,-22,-3,44,6,outline)
    block(c,-21,-2,42,4,'#ffb552')
    block(c,-19,-2,38,3,'#70293e')
  }
  c.restore()
}

export function lid(c: Pen, loosen: number) {
  c.save()
  c.scale(3,3)
  block(c,-25,-9,50,11,outline)
  block(c,-24,-8,48,9,'#c42042')
  block(c,-24,-8,45,7,'#fa4854')
  block(c,-23,-8,44,2,'#ff9282')
  block(c,-6,-8,12,9,honey)
  block(c,-5,-8,9,8,gold)
  block(c,-4,-8,3,7,cream)
  for(const side of [1,-1]){
    c.save()
    c.translate(0,-10)
    c.scale(side,1)
    // Pull the end back through the knot, then let the loose ends curl.
    const path=new Path2D()
    path.moveTo(0,0)
    path.quadraticCurveTo(-19+12*loosen,-2-18*loosen,-14-5*loosen,-11+2*loosen)
    path.quadraticCurveTo(-9-16*loosen,-15+13*loosen,-30*loosen,(-11+side*4)*loosen)
    c.strokeStyle=outline
    c.lineWidth=6
    c.stroke(path)
    c.strokeStyle=gold
    c.lineWidth=4
    c.stroke(path)
    c.strokeStyle=cream
    c.lineWidth=1
    c.stroke(path)
    c.restore()
  }
  block(c,-4,-14,8,6,outline)
  block(c,-3,-13,6,4,gold)
  block(c,-3,-13,5,2,cream)
  c.restore()
}
