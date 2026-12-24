type Pen = CanvasRenderingContext2D

// Build the village once per viewport, on the same pixel grid as the gift.
export function village(width: number, height: number, unit: number) {
  const layer = document.createElement('canvas')
  layer.width = Math.round(width / unit)
  layer.height = Math.round(height / unit)
  const pen = layer.getContext('2d')!
  const w = layer.width, h = layer.height
  const mid = Math.round(w / 2), extra = Math.round((h - 400) / 2)
  let seed = 241225
  function rand() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  function rect(x: number, y: number, dx: number, dy: number, color: string) {
    pen.fillStyle = color
    pen.fillRect(Math.round(x), Math.round(y), Math.round(dx), Math.round(dy))
  }
  const sky = pen.createLinearGradient(0, 0, 0, extra + 290)
  ;['#0f1639', '#1b2751', '#32497a', '#637aae', '#ce92ac', '#ffc6ae'].forEach((color,i) => sky.addColorStop(i/5,color))
  pen.fillStyle = sky
  pen.fillRect(0,0,w,h)
  const lights: [number,number][] = []
  function bulb(x: number, y: number, color: string) {
    lights.push([Math.round(x),Math.round(y)])
    glow(pen,x,y,7,'#ffb03d73')
    rect(x-1,y-1,3,3,color)
    rect(x,y,1,1,'#ffffd7')
  }
  for (let i=0; i<w*.75; i++) {
    const x = rand()*w, y = rand()*(extra+190)
    rect(x,y,1,1,rand()<.5?'#ffffff59':'#ffecb5bd')
    if (i%12===0) {
      rect(x-1,y,3,1,'#fff1c4')
      rect(x,y-2,1,5,'#fff1c4')
    }
  }
  const wire = (x: number) => 5 + 17 * Math.cos((x-mid) / 67) ** 2
  for (let x=0; x<w; x++) rect(x,wire(x),1,2,'#131831')
  for (let x=mid%15; x<w; x+=15) {
    const y = Math.round(wire(x))
    rect(x-1,y+1,3,4,'#5e474a')
    bulb(x,y+6,['#ffb849','#ff8676','#ffe7aa','#9ee4ce'][Math.floor(x/15)%4])
  }
  pen.translate(0,extra)
  for (let i=0; i<3; i++) {
    for (let x=0; x<w; x++) {
      const ridge = 206+i*19 + 12*Math.sin(x*.038+i*2) + 10*Math.sin(x*.065-i*3)
      rect(x,ridge+rand()*2,1,120,['#927da5','#616694','#354a75'][i])
    }
  }
  for(let x=0; x<w; x+=4) {
    const top=237+Math.sin(x/24)*6+rand()*19
    for(let j=0;j<26;j++) rect(x-j/6,top+j,1+j/3,1,'#34446a')
  }
  function house(x: number, bottom: number, size: number) {
    const y=bottom-size
    rect(x-size,y,size*2,size,'#683f59')
    rect(x+size/2,y-size,5,size,'#553e56')
    rect(x+size/2-1,y-size-1,7,3,'#fff4ee')
    for (let i=-size-4;i<=size+4;i++) {
      const edge = y-size+Math.abs(i)*.85
      rect(x+i,edge,1,8,'#432f50')
      rect(x+i,edge,1,5,'#d6dcfa')
      rect(x+i,edge,1,2,'#fff8f5')
    }
    for(const dx of [-.55,0,.55]) {
      const wx=x+dx*size
      const wy=dx?y+8:y
      glow(pen,wx,wy,10,'#ffb35b8c')
      rect(wx-3,wy,6,8,'#ffcc76')
      rect(wx,wy,1,8,'#95554c')
      rect(wx-3,wy+3,6,1,'#96594a')
      rect(wx-4,wy+8,8,2,'#ffebd9')
    }
  }
  for (const side of [-1,1]) {
    for(let d=68;d<mid+32;d+=45) house(mid+side*d,272+rand()*10,14+rand()*9)
  }
  function tree(x: number, bottom: number, size: number, lit: boolean) {
    rect(x-2,bottom-13,5,13,'#383755')
    for(let k=3;k>=0;k--){
      const top=bottom-size+size*.173*k
      const len=Math.floor(size*(.26+k*.05))
      for(let j=0;j<len;j++){
        const r=Math.round(j*.63)
        const snow=j<len*.47
        rect(x-r,top+j,2*r+1,2,snow?'#c4daf9':'#193953')
        rect(x-r,top+j,r+1,1,snow?'#eff8ff':'#296073')
        if(j>len*.35 && j<len*.64 && j%3===0) {
          rect(x-r,top+j,Math.floor(rand()*r)+1,2,'#d6eafa')
          rect(x+r*.45,top+j,r*.55,1,'#9dbce5')
        }
      }
      if(lit) for(let n=-1;n<=1;n++) bulb(x+n*len*.34,top+len*.75+n*2, (k+n)%2 ? '#ff8271':'#ffda65')
    }
  }
  for(let x=0;x<w;x++) {
    const y=268+Math.sin(x*.028)*7
    rect(x,y,1,h,'#95b1dc')
    rect(x,y+4,1,h,'#cedcf7')
  }
  for(const side of [-1,1]){
    for(let d=95; d<mid+28;d+=49+Math.round(rand()*53)){
      tree(mid+side*d,286+rand()*6,side===1 && d===95 ? 119:70+rand()*52,d===95 || rand()>.44)
    }
  }
  for(let x=0;x<w;x++) {
    const edge=282+7*Math.cos((x-mid)/34)
    rect(x,edge,1,h,'#f4f5ff')
    rect(x,edge+4,1,h,'#dfe6fa')
    rect(x,331+9*Math.sin(x/46),1,h,'#c2d3f1')
    rect(x,356+8*Math.cos(x/37),1,h,'#e4ecff')
  }
  for(let i=0;i<w*.45;i++){
    const x=rand()*w, y=303+rand()*(h-extra-303)
    rect(x,y,2+rand()*6,1,rand()>.6?'#a6bfe8':'#fff')
  }
  pen.resetTransform()
  return {layer,lights}
}

export function glow(c: Pen,x: number,y: number,r: number,color: string) {
  const gradient=c.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=gradient
  c.fillRect(x-r,y-r,r*2,r*2)
}
