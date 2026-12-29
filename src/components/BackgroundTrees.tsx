import { useEffect, useRef, memo } from 'react'

type BackgroundTreesProps = {
  isDarkMode: boolean
}

// Soft, faint lines: they need no more pixels than this
const MAX_DPR = 1
const FRAME_MS = 1000 / 30

function getScrollProgress() {
  const doc = document.documentElement
  const max = Math.max(1, doc.scrollHeight - window.innerHeight)
  return Math.min(1, Math.max(0, window.scrollY / max))
}

const vertexShader = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const getFragmentShader = (isLowPower: boolean) => `
precision highp float;

uniform float uTime;
uniform float uTheme;
uniform float uScroll;
uniform vec2 uMouse;
varying vec2 vUv;

#define TREES ${isLowPower ? 3 : 5}
#define BRANCHES ${isLowPower ? 2 : 3}

// Simple noise functions for organic feel
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for(int i = 0; i < 3; i++) {
    value += amplitude * noise(p);
    p *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

// Tree branch pattern
float treeBranch(vec2 uv, vec2 start, vec2 direction, float length, float thickness) {
  vec2 pos = uv - start;
  float angle = atan(direction.y, direction.x);
  float c = cos(angle);
  float s = sin(angle);

  // Rotate point to align with branch direction
  vec2 rotated = vec2(
    pos.x * c + pos.y * s,
    -pos.x * s + pos.y * c
  );

  // Create branch shape
  float dist = abs(rotated.y);
  float along = rotated.x;

  // Most of the screen is not on this branch: nothing to work out there
  if (along < -0.1 || along >= length || dist > (thickness + 0.01) * 1.3) {
    return 0.0;
  }

  // Branch tapers and has some organic variation
  float taper = 1.0 - smoothstep(0.0, length, along);
  float organic = fbm(rotated * 8.0 + uTime * 0.12) * 0.3;
  taper *= (1.0 + organic);

  float branch = smoothstep(thickness + 0.01, thickness - 0.01, dist / taper);
  branch *= smoothstep(-0.1, 0.0, along) * smoothstep(length + 0.1, length, along);

  return branch;
}

void main() {
  vec2 uv = vUv;
  vec2 st = uv;

  // Theme-aware base colors (very subtle)
  vec3 branchColorLight = vec3(0.85, 0.9, 0.95);  // Soft gray-blue for light mode
  vec3 branchColorDark = vec3(0.15, 0.25, 0.4);   // Dark blue-gray for dark mode
  vec3 branchColor = mix(branchColorLight, branchColorDark, uTheme);

  vec3 glowColorLight = vec3(0.9, 0.95, 1.0);     // Soft white glow for light mode
  vec3 glowColorDark = vec3(0.3, 0.5, 0.8);       // Blue glow for dark mode
  vec3 glowColor = mix(glowColorLight, glowColorDark, uTheme);

  float branches = 0.0;
  float glow = 0.0;

  // Create multiple branching trees from bottom of screen
  for(int tree = 0; tree < TREES; tree++) {
    vec2 treeRoot = vec2(0.1 + float(tree) * 0.2 + hash(vec2(float(tree), 0.0)) * 0.1, 0.05);

    // Subtle mouse influence on growth direction (wind-like, with vertical following)
    vec2 mouseDir = normalize(uMouse - treeRoot);
    vec2 baseDir = vec2(0.0, 1.0); // Grow upward
    vec2 growthDir = normalize(mix(baseDir, mouseDir, 0.18));

    // Main trunk with stretching effect based on mouse
    float mouseDistToTree = distance(treeRoot, uMouse);
    float stretchFactor = 1.0 + (1.0 - smoothstep(0.0, 0.5, mouseDistToTree)) * 0.22;
    float trunkLength = (0.3 + uScroll * 0.4 + sin(uTime * 0.45 + float(tree)) * 0.1) * stretchFactor;
    float trunkThickness = 0.008;
    branches += treeBranch(st, treeRoot, growthDir, trunkLength, trunkThickness);

    // Branches
    vec2 currentPos = treeRoot + growthDir * trunkLength * 0.6;
    for(int branch = 0; branch < BRANCHES; branch++) {
      float branchAngle = (float(branch) - 1.0) * 0.8 + sin(uTime * 0.28 + float(tree + branch)) * 0.3;
      vec2 branchDir = vec2(sin(branchAngle), cos(branchAngle));
      branchDir = normalize(mix(branchDir, mouseDir, 0.12));

      float branchStretch = 1.0 + (1.0 - smoothstep(0.0, 0.4, distance(currentPos, uMouse))) * 0.18;
      float branchLength = (0.15 + uScroll * 0.2 + hash(vec2(float(tree), float(branch))) * 0.1) * branchStretch;
      float branchThickness = 0.004;
      branches += treeBranch(st, currentPos, branchDir, branchLength, branchThickness);

      // Sub-branches
      vec2 subPos = currentPos + branchDir * branchLength * 0.7;
      for(int sub = 0; sub < 2; sub++) {
        float subAngle = branchAngle + (float(sub) - 0.5) * 1.2 + sin(uTime * 0.35 + float(tree + branch + sub)) * 0.2;
        vec2 subDir = vec2(sin(subAngle), cos(subAngle));
        subDir = normalize(mix(subDir, mouseDir, 0.08));

        float subStretch = 1.0 + (1.0 - smoothstep(0.0, 0.3, distance(subPos, uMouse))) * 0.15;
        float subLength = (0.08 + uScroll * 0.1) * subStretch;
        float subThickness = 0.002;
        branches += treeBranch(st, subPos, subDir, subLength, subThickness);
      }
    }
  }

  // Add subtle glow effect
  glow = branches * 0.3;

  // Combine colors
  vec3 color = branchColor * branches + glowColor * glow;

  // Add very subtle movement animation
  color *= 0.8 + sin(uTime * 0.2) * 0.1;

  // Mouse interaction creates subtle highlight
  float mouseDist = distance(st, uMouse);
  float mouseGlow = 1.0 - smoothstep(0.0, 0.3, mouseDist);
  color += glowColor * mouseGlow * 0.1;

  // Very low opacity for subtlety
  float alpha = (branches + glow * 0.5) * 0.08;

  // Fade edges slightly
  vec2 center = st - 0.5;
  alpha *= 1.0 - dot(center, center) * 0.3;

  gl_FragColor = vec4(color, alpha);
}
`

function createProgram(gl: WebGLRenderingContext, isLowPower: boolean) {
  const program = gl.createProgram()
  if (!program) return null
  const sources: Array<[number, string]> = [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, getFragmentShader(isLowPower)],
  ]
  for (const [type, source] of sources) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

/** Faint trees behind the page. One small shader, so no 3D library. */
function BackgroundTrees({ isDarkMode }: BackgroundTreesProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const setThemeRef = useRef<((dark: boolean) => void) | null>(null)
  const firstTheme = useRef(isDarkMode)

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas?.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
      premultipliedAlpha: true,
    })
    if (!canvas || !gl) return

    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    const isLowPower =
      Boolean(nav.connection?.saveData) || (nav.hardwareConcurrency ?? 8) <= 4
    const program = createProgram(gl, isLowPower)
    if (!program) return
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    )
    const position = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(
      gl.SRC_ALPHA,
      gl.ONE_MINUS_SRC_ALPHA,
      gl.ONE,
      gl.ONE_MINUS_SRC_ALPHA
    )

    const uTime = gl.getUniformLocation(program, 'uTime')
    const uTheme = gl.getUniformLocation(program, 'uTheme')
    const uScroll = gl.getUniformLocation(program, 'uScroll')
    const uMouse = gl.getUniformLocation(program, 'uMouse')

    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const now = {
      time: 0,
      theme: firstTheme.current ? 1 : 0,
      scroll: getScrollProgress(),
      x: 0.5,
      y: 0.5,
    }
    const target = { ...now }

    const draw = () => {
      gl.uniform1f(uTime, now.time)
      gl.uniform1f(uTheme, now.theme)
      gl.uniform1f(uScroll, now.scroll)
      gl.uniform2f(uMouse, now.x, now.y)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr))
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
      draw()
    }

    let raf = 0
    let last = 0
    const tick = (at: number) => {
      raf = window.requestAnimationFrame(tick)
      // A little early is early enough, or 30 frames a second become 20
      if (at - last < FRAME_MS - 4) return
      now.time += Math.min(0.1, (at - last) / 1000)
      last = at
      now.theme += (target.theme - now.theme) * 0.06
      now.scroll += (target.scroll - now.scroll) * 0.08
      now.x += (target.x - now.x) * 0.06
      now.y += (target.y - now.y) * 0.06
      draw()
    }
    const update = () => {
      window.cancelAnimationFrame(raf)
      if (still.matches) {
        now.theme = target.theme
        now.scroll = target.scroll
        draw()
      } else if (!document.hidden) {
        last = performance.now()
        raf = window.requestAnimationFrame(tick)
      }
    }

    const onScroll = () => {
      target.scroll = getScrollProgress()
      if (still.matches) update()
    }
    const onMouseMove = (event: MouseEvent) => {
      target.x = event.clientX / window.innerWidth
      target.y = 1 - event.clientY / window.innerHeight
    }
    setThemeRef.current = (dark) => {
      target.theme = dark ? 1 : 0
      if (still.matches) update()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    document.addEventListener('visibilitychange', update)
    still.addEventListener('change', update)
    update()

    return () => {
      window.cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('visibilitychange', update)
      still.removeEventListener('change', update)
      setThemeRef.current = null
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [])

  useEffect(() => {
    setThemeRef.current?.(isDarkMode)
  }, [isDarkMode])

  return (
    <canvas
      ref={canvasRef}
      className='fixed inset-0 w-full h-full z-[-20] pointer-events-none'
      aria-hidden='true'
    />
  )
}

export default memo(BackgroundTrees)
