const get = id => document.getElementById(id)
const audio = document.querySelector('audio')
const player = document.querySelector('.player')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const mouse = matchMedia('(hover: hover) and (pointer: fine)')
const full_name = get('name').textContent
const discord_id = document.querySelector('.identity').href.split('/').pop()
let typing_timer
let message_timer

function message(text) {
  clearTimeout(message_timer)
  get('message').textContent = text
  message_timer = setTimeout(() => get('message').textContent = '', 2600)
}

function type_name(length = 0, deleting = false) {
  clearTimeout(typing_timer)
  const value = motion.matches ? full_name : full_name.slice(0, length)
  get('name').textContent = value
  document.title = value + (motion.matches ? '' : '|')
  if (motion.matches) return
  const full = length === full_name.length
  const erase = full || (deleting && length > 0)
  const delay = full ? 5000 : deleting && !length ? 380 : erase ? 61 : 112
  typing_timer = setTimeout(() => type_name(length + (erase ? -1 : 1), erase), delay)
}

function format(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

function progress() {
  if (!Number.isFinite(audio.duration)) return
  const seek = get('seek')
  seek.max = audio.duration
  seek.value = audio.currentTime
  get('duration').textContent = format(audio.duration)
  get('now').textContent = format(audio.currentTime)
  seek.setAttribute('aria-valuetext', format(audio.currentTime))
  seek.parentElement.style.setProperty('--played', (100 * audio.currentTime / audio.duration) + '%')
}

function toggle_play() {
  if (audio.paused) audio.play().catch(() => message('Playback unavailable. Try pressing play.'))
  else audio.pause()
}

function update_play() {
  player.classList.toggle('playing', !audio.paused)
  get('play').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause')
}

function update_volume() {
  const muted = audio.muted || audio.volume === 0
  player.classList.toggle('muted', muted)
  get('mute').setAttribute('aria-label', muted ? 'Unmute' : 'Mute')
}

get('play').onclick = toggle_play
get('volume').oninput = e => {
  audio.volume = +e.target.value
  audio.muted = audio.volume === 0
}
get('mute').onclick = () => {
  if (!audio.volume) {
    get('volume').value = .4
    audio.volume = .4
    audio.muted = false
  } else audio.muted = !audio.muted
}
get('seek').oninput = e => {
  if (Number.isFinite(audio.duration)) {
    audio.currentTime = +e.target.value
    progress()
  }
}
audio.onplay = audio.onpause = update_play
audio.onvolumechange = update_volume
audio.ontimeupdate = audio.onloadedmetadata = progress
progress()

get('more').onclick = () => {
  const projects = get('projects')
  projects.hidden = !projects.hidden
  get('more').setAttribute('aria-expanded', String(!projects.hidden))
  get('more').firstChild.textContent = projects.hidden ? 'All projects ' : 'Show less '
  if (!projects.hidden) projects.scrollIntoView({block:'nearest',behavior:motion.matches ? 'instant' : 'smooth'})
}

get('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(discord_id)
    message('Discord ID copied')
  } catch {
    message(discord_id)
  }
}

async function presence() {
  if (document.hidden) return
  const dot = get('presence')
  try {
    const response = await fetch('https://api.lanyard.rest/v1/users/' + discord_id, {signal:AbortSignal.timeout(6000)})
    const {data,success} = await response.json()
    if (!success || !data) throw Error()
    const status = {online:'Online',idle:'Idle',dnd:'Do not disturb',offline:'Offline'}[data.discord_status]
    dot.hidden = !status
    dot.className = data.discord_status
    dot.title = status || ''
    const custom = data.activities?.find(a => a.type === 4)
    const game = data.activities?.find(a => a.type === 0)
    get('activity').textContent = game ? 'Playing ' + game.name : custom?.state || status || 'He/Him'
  } catch {
    dot.hidden = true
    get('activity').textContent = 'He/Him'
  }
}

document.querySelectorAll('a').forEach(link => {
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
})

get('enter').addEventListener('click', () => {
  audio.volume = +get('volume').value
  toggle_play()
  document.body.classList.add('entered')
  document.querySelector('main').inert = false
  get('enter').inert = true
  type_name()
  presence()
  setInterval(presence, 30000)
  motion.onchange = () => type_name()
}, {once:true})

for (let i = 0; i < 68; i++) {
  const star = document.createElement('i')
  const size = i < 9 ? 6 + Math.random() * 9 : 1 + Math.random() * 1.8
  if (i < 9) star.className = 'glint'
  Object.assign(star.style, {
    left: Math.random() * 100 + '%', top: Math.random() * 90 + '%',
    width: size + 'px', height: size + 'px', animationDelay: -10 * Math.random() + 's'
  })
  get('stars').append(star)
}

const cursor = get('cursor')
function hide_cursor() { document.documentElement.classList.remove('custom') }
window.addEventListener('blur', hide_cursor)
document.addEventListener('pointerleave', hide_cursor)
document.addEventListener('pointermove', e => {
  if (!mouse.matches || motion.matches || e.pointerType !== 'mouse') return hide_cursor()
  document.documentElement.classList.add('custom')
  cursor.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'
  cursor.classList.toggle('hot', !!e.target.closest('button:not(#enter),a,input'))
})
document.addEventListener('pointerdown', () => cursor.classList.add('tap'))
cursor.onanimationend = () => cursor.classList.remove('tap')
document.querySelectorAll('.panel').forEach(panel => {
  panel.onpointermove = e => {
    if (!mouse.matches || motion.matches || e.pointerType !== 'mouse') return
    const box = panel.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const y = (e.clientY - box.top) / box.height
    panel.style.setProperty('--x', x * 100 + '%')
    panel.style.setProperty('--y', y * 100 + '%')
    panel.style.setProperty('--rx', (0.5 - y) * 3 + 'deg')
    panel.style.setProperty('--ry', (x - 0.5) * 4 + 'deg')
  }
})
