export const duration = 5000
export const clamp = (n: number) => Math.min(1, Math.max(0,n))
export function smooth(t: number) {
  const f = clamp(t)
  return f*f*(3-2*f)
}
function bounce(t: number, start: number, length: number, height: number) {
  const f = clamp((t-start)/length)
  return 4*f*(1-f)*height
}
export function motion(t: number) {
  const lift = smooth((t-1070)/1670)
  const drift = smooth((t-1590)/1480)
  const jump = bounce(t,3400,540,25) + bounce(t,3940,270,7)
  const lidTime = clamp((t-890)/1000)
  return {
    open: t>=890,
    lidX: -137*(1-(1-lidTime)**1.6),
    lidY: 69*lidTime-bounce(t,890,1000,170)-bounce(t,1890,320,22)-bounce(t,2210,152,6),
    lidAngle: -6.12*smooth(lidTime)+.34*Math.sin(Math.PI*clamp((t-1890)/350)),
    lidSize: 1-.25*smooth(lidTime),
    jump,
    x: 36*drift + 128*Math.sin(Math.PI*smooth((t-1070)/1960)),
    y: 544 - lift*300 - bounce(t,2620,590,16) - bounce(t,3210,205,6) - jump,
    scale: smooth((t-1070)/430)*(1+.35*Math.sin(Math.PI*lift)),
    angle: (smooth((t-1080)/1900)-1)*Math.PI*2,
    face: t>=3270 ? 'happy' : (t>=690 && t<1260) || (t>=3140 && t<3270) ? 'blink' : 'idle',
  } as const
}
