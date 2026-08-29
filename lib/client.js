window.__ModuleLoader__.load({
	id: "dsh-official-port-nav",
	factory: (require) => {
		var module = { exports: {} };
		var React = require("react");
		function insertCss(css) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-official-port-nav";
			tag.textContent = css;
			document.head.appendChild(tag);
			return () => { if (tag.parentNode !== null) tag.parentNode.removeChild(tag); };
		}
		const plugin = (function () {
// DSH dynamic-plugin client half: conversation navigator (chat minimap) — v23.
//
// v23 自制滚动条：原生滚动条彻底移除（无上下三角），换成 4px 细轨道 +
// 圆角滑块，滑块行程覆盖整条轨道（能一路滑到最底），点轨道跳转、按住拖动。
//
// v22（保持）：可见内容距面板上下边缘恒定 12px（视口内缩），上下虚化 30px。
// v18（保持）：收起状态 = 展开面板视口的映射，横杠随面板滚动实时移动。
// v17（保持）：横杠是唯一一套，hover/选中直接作用在横杠上。
// 其余：轨道右 28px 垂直居中不动、面板 245 宽、行高 P（27~60px）、文字 13px、
// 详情 5 行 JS 截断、点击瞬移到消息顶部后闪 1.8s、移出立即渐隐、tooltip 400ms 延迟、
// 保留滚动位置、只收集用户消息、零侵入、定时器走 ctx.timer。

const NAV_CSS = `.navigator-wrapper{
position:fixed;
right:28px;
top:50%;
transform:translateY(-50%);
z-index:9999;
pointer-events:auto;
width:44px;
display:flex;
justify-content:flex-end;
}
.navigator-wrapper.nav-empty{
pointer-events:none;
}
.navigator-bar{
width:14px;
display:flex;
flex-direction:column;
align-items:flex-end;
min-height:150px;
cursor:pointer;
flex:none;
}
.navigator-bars{
position:absolute;
top:0;
right:0;
width:14px;
z-index:2;
}
.node{
position:absolute;
right:0;
width:8px;
height:2px;
border-radius:999px;
background:#39393b;
cursor:pointer;
}
.node.hovered{
background:#414143;
}
.node.active{
width:12px;
height:3px;
background:#5091f0;
}
.navigator-panel{
position:absolute;
right:-6px;
top:-8px;
width:253px;
max-height:calc(100vh - 32px);
box-sizing:border-box;
background:rgba(30,30,30,.92);
backdrop-filter:blur(12px);
border-radius:16px;
box-shadow:0 8px 30px rgba(0,0,0,.35);
animation:nav-fade .22s ease;
transition:opacity .22s ease;
}
.navigator-panel.nav-closing{
opacity:0;
}
@keyframes nav-fade{
from{opacity:0}
to{opacity:1}
}
.navigator-scroll{
position:absolute;
left:0;
right:0;
top:12px;
bottom:12px;
overflow-y:auto;
scrollbar-width:none;
-ms-overflow-style:none;
animation:nav-content .22s ease .09s backwards;
}
@keyframes nav-content{
from{opacity:0}
to{opacity:1}
}
.navigator-scroll::-webkit-scrollbar{display:none;width:0;height:0}
.nav-scroll-track{
position:absolute;
right:0;
top:12px;
bottom:12px;
width:6px;
cursor:pointer;
touch-action:none;
z-index:1;
}
.nav-scroll-thumb{
position:absolute;
right:0;
width:6px;
border-radius:999px;
background:rgba(255,255,255,.10);
transition:width .15s ease, background-color .15s ease, transform .15s ease;
}
.nav-scroll-thumb:hover{
width:8px;
background:rgba(255,255,255,.16);
transform:scaleY(1.15);
}
.panel-fade-top,.panel-fade-bottom{
position:absolute;
left:0;
right:0;
height:30px;
pointer-events:none;
z-index:1;
}
.panel-fade-top{
top:0;
border-radius:16px 16px 0 0;
background:linear-gradient(180deg, rgba(30,30,30,.95), rgba(30,30,30,0));
}
.panel-fade-bottom{
bottom:0;
border-radius:0 0 16px 16px;
background:linear-gradient(0deg, rgba(30,30,30,.95), rgba(30,30,30,0));
}
.message-item{
box-sizing:border-box;
display:flex;
align-items:center;
gap:8px;
padding:0 30px 0 30px;
cursor:pointer;
color:#c6c6c6;
font-size:13px;
line-height:18px;
font-weight:400;
white-space:nowrap;
}
.message-item:hover{
color:#d6d6d6;
}
.message-item.selected{
color:#5091f0;
}
.preview{
flex:1;
min-width:0;
overflow:hidden;
text-overflow:ellipsis;
}
.tooltip{
position:absolute;
right:calc(100% - 17px);
width:282px;
max-height:84px;
box-sizing:border-box;
padding:7px 10px;
background:#43454a;
color:#f0f0f0;
border-radius:14px;
box-shadow:0 10px 30px rgba(0,0,0,.45);
z-index:10000;
font-size:13px;
line-height:14px;
transform:translateY(-50%);
display:-webkit-box;
-webkit-box-orient:vertical;
-webkit-line-clamp:5;
overflow:hidden;
}`

// 跳转后目标消息的“亮一下”高亮。
const BRIDGE_CSS = `.conv-nav-flash{position:relative}
.conv-nav-flash::after{
content:"";
position:absolute;
inset:0;
border-radius:12px;
pointer-events:none;
z-index:2;
background:rgba(80,145,240,0);
animation:conv-nav-flash 1.8s ease-out;
}
@keyframes conv-nav-flash{
0%{background:rgba(80,145,240,.32);box-shadow:0 0 0 1px rgba(80,145,240,.35)}
70%{background:rgba(80,145,240,.10)}
100%{background:rgba(80,145,240,0);box-shadow:0 0 0 1px rgba(80,145,240,0)}
}`

const TRAILING_META = /(\s*\d{1,2}:\d{2}(?::\d{2})?)(\s*·\s*\d+(?:\.\d+)?s)?(\s*·\s*\d+(?:\.\d+)?\s*tps)?\s*$/

// JS 兜底截断：详情最多 maxLines 行，超出裁掉并加省略号（不依赖浏览器 CSS 截断）
function clampText(text, maxLines) {
  const budget = maxLines * 19
  let units = 0
  let out = ''
  for (const ch of text) {
    const w = ch.charCodeAt(0) > 255 ? 1 : 0.5
    if (units + w > budget) return out + '…'
    units += w
    out += ch
  }
  return text
}

function findScroller() {
  const candidates = document.querySelectorAll('[data-conversation-scroll]')
  for (const el of candidates) {
    if (el.getClientRects().length > 0) return el
  }
  const flow = document.querySelector('[data-chat-flow]')
  let node = flow
  while (node !== null) {
    if (node.scrollHeight > node.clientHeight + 1) return node
    node = node.parentElement
  }
  return null
}

function trackMaxHeight() {
  const vh = typeof window !== 'undefined' && typeof window.innerHeight === 'number' ? window.innerHeight : 800
  return Math.min(vh * 0.7, 620)
}

function tooltipHeightFor(text) {
  const lines = Math.max(1, Math.ceil((text || '').length / 20))
  return Math.min(84, lines * 14 + 14)
}

function NavigatorBridge(props) {
  const ctx = props.ctx
  const [messages, setMessages] = React.useState([])
  const [activeId, setActiveId] = React.useState(null)
  const [open, setOpen] = React.useState(false)
  const [fading, setFading] = React.useState(false)
  const [hoverId, setHoverId] = React.useState(null)
  const [tipTop, setTipTop] = React.useState(null)
  const [panelScroll, setPanelScroll] = React.useState(null)
  const closeTimer = React.useRef(null)
  const exitTimer = React.useRef(null)
  const tipTimer = React.useRef(null)
  const elsRef = React.useRef(new Map())
  const rowEls = React.useRef(new Map())
  const msgsRef = React.useRef([])
  const sigRef = React.useRef('')
  const scrollerRef = React.useRef(null)
  const panelRef = React.useRef(null)
  const scrollBoxRef = React.useRef(null)
  const trackRef = React.useRef(null)
  const hoverIdRef = React.useRef(null)

  function scan() {
    const scroller = scrollerRef.current
    const rows = scroller === null ? [] : scroller.querySelectorAll('[data-chat-flow-kind]')
    const next = []
    const els = new Map()
    for (const el of rows) {
      if (el.getAttribute('data-chat-flow-kind') !== 'user') continue
      if (el.getClientRects().length === 0) continue
      const key = el.getAttribute('data-chat-flow-key') || el.getAttribute('data-chat-anchor-key') || ''
      if (key === '') continue
      let text = (el.innerText || '').replace(/\s+/g, ' ').trim()
      text = text.replace(TRAILING_META, '').trim()
      if (text === '') continue
      els.set(key, el)
      next.push({ id: key, content: text.slice(0, 8000) })
    }
    elsRef.current = els
    const sig = next.map((m) => m.id + ':' + m.content.length + ':' + m.content.slice(0, 24)).join('|')
    if (sig !== sigRef.current) {
      sigRef.current = sig
      msgsRef.current = next
      setMessages(next)
    }
  }

  function computeActive() {
    const scroller = scrollerRef.current
    if (scroller === null) return
    const vr = scroller.getBoundingClientRect()
    if (vr.height === 0) return
    const line = vr.top + Math.min(vr.height * 0.35, 140)
    let best = null
    for (const m of msgsRef.current) {
      const el = elsRef.current.get(m.id)
      if (el === undefined) continue
      const r = el.getBoundingClientRect()
      if (r.height === 0) continue
      if (r.top <= line) best = m.id
      else break
    }
    if (best === null && msgsRef.current.length > 0) best = msgsRef.current[0].id
    setActiveId((prev) => (prev === best ? prev : best))
  }

  function scrollToMessage(id) {
    const el = elsRef.current.get(id)
    if (el === undefined) return
    try {
      el.scrollIntoView({ behavior: 'auto', block: 'start' })
    } catch (err) {
      el.scrollIntoView(true)
    }
    ctx.timer.timeout(() => {
      if (!el.isConnected) return
      el.classList.remove('conv-nav-flash')
      void el.offsetWidth
      el.classList.add('conv-nav-flash')
    }, 120)
    ctx.timer.timeout(() => {
      if (el.isConnected) el.classList.remove('conv-nav-flash')
    }, 1920)
    setActiveId(id)
  }

  React.useEffect(() => {
    let io = null
    let mo = null
    let intervalDispose = null
    let pendingScan = null
    let detachScroll = () => {}
    let currentScroller = null

    const throttled = ctx.timer.throttle(() => computeActive(), 120)

    function observeRows() {
      if (io !== null) {
        io.disconnect()
        io = null
      }
      const scroller = scrollerRef.current
      if (scroller === null || typeof IntersectionObserver !== 'function') return
      io = new IntersectionObserver(() => throttled(), { root: scroller, threshold: 0 })
      for (const m of msgsRef.current) {
        const el = elsRef.current.get(m.id)
        if (el !== undefined) io.observe(el)
      }
    }

    function refresh() {
      const scroller = findScroller()
      if (scroller !== scrollerRef.current) scrollerRef.current = scroller
      scan()
      if (scroller !== currentScroller) {
        detachScroll()
        currentScroller = scroller
        if (scroller === null) {
          detachScroll = () => {}
        } else {
          const onScroll = () => throttled()
          scroller.addEventListener('scroll', onScroll, { passive: true })
          detachScroll = () => scroller.removeEventListener('scroll', onScroll)
        }
      }
      observeRows()
      computeActive()
    }

    function schedule(records) {
      let relevant = false
      for (const rec of records) {
        const t = rec.target
        const scroller = scrollerRef.current
        if (scroller !== null && t instanceof Node && scroller.contains(t)) {
          relevant = true
          break
        }
      }
      if (!relevant) return
      if (pendingScan !== null) return
      pendingScan = ctx.timer.timeout(() => {
        pendingScan = null
        refresh()
      }, 250)
    }

    mo = new MutationObserver(schedule)
    mo.observe(document.body, { childList: true, subtree: true, characterData: true })
    intervalDispose = ctx.timer.interval(refresh, 900)
    refresh()

    return () => {
      if (io !== null) io.disconnect()
      if (mo !== null) mo.disconnect()
      detachScroll()
      if (intervalDispose !== null) intervalDispose()
      if (pendingScan !== null) pendingScan()
      throttled.dispose()
    }
  }, [])

  // 实时定位：聊天滚到新消息时，映射自动跟随到该条（不点也出蓝色）
  React.useEffect(() => {
    if (activeId === null) return
    const list = msgsRef.current
    const idx = list.findIndex((m) => m.id === activeId)
    if (idx < 0) return
    const N = list.length
    const shownN = Math.min(N, 10)
    const PP = shownN <= 1 ? 27 : Math.max(27, Math.min(60, Math.round(238 / (shownN - 1))))
    const pH = 24 + PP * shownN
    const maxS = Math.max(0, 24 + N * PP - pH)
    const target = Math.max(0, Math.min(maxS, Math.round(idx * PP - (pH - PP) / 2)))
    setPanelScroll((prev) => (prev === target ? prev : target))
  }, [activeId])

  // 面板打开时同步 panelScroll 到滚动容器
  React.useEffect(() => {
    if (!open || scrollBoxRef.current === null || panelScroll === null) return
    const box = scrollBoxRef.current
    const maxS = Math.max(0, box.scrollHeight - box.clientHeight)
    const target = Math.max(0, Math.min(panelScroll, maxS))
    if (Math.abs(box.scrollTop - target) > 1) box.scrollTop = target
  }, [panelScroll, open])

  // 展开时：保留上次滚动位置（从未滚动过才默认滚到底部）
  React.useEffect(() => {
    if (!open || scrollBoxRef.current === null) return
    const box = scrollBoxRef.current
    const maxS = Math.max(0, box.scrollHeight - box.clientHeight)
    if (panelScroll === null) {
      box.scrollTop = box.scrollHeight
      setPanelScroll(maxS)
    } else {
      const target = Math.max(0, Math.min(panelScroll, maxS))
      box.scrollTop = target
      setPanelScroll(target)
    }
  }, [open])

  function enter() {
    if (closeTimer.current !== null) {
      closeTimer.current()
      closeTimer.current = null
    }
    if (exitTimer.current !== null) {
      exitTimer.current()
      exitTimer.current = null
    }
    setFading(false)
    setOpen(true)
  }

  function leave() {
    if (exitTimer.current !== null) exitTimer.current()
    setFading(true)
    exitTimer.current = ctx.timer.timeout(() => {
      exitTimer.current = null
      setFading(false)
      setOpen(false)
    }, 230)
  }

  function clearTipTimer() {
    if (tipTimer.current !== null) {
      tipTimer.current()
      tipTimer.current = null
    }
  }

  function updateTipTop() {
    const id = hoverIdRef.current
    if (id === null) return
    const row = rowEls.current.get(id)
    const panel = panelRef.current
    if (row === undefined || panel === null) return
    const msg = msgsRef.current.find((m) => m.id === id)
    if (msg === undefined) return
    const pr = panel.getBoundingClientRect()
    const rr = row.getBoundingClientRect()
    const center = rr.top - pr.top + rr.height / 2
    const tipH = tooltipHeightFor(msg.content)
    const margin = Math.min(51, Math.max(22, tipH / 2 + 8))
    setTipTop(Math.max(margin, Math.min(pr.height - margin, center)))
  }

  function rowEnter(id) {
    clearTipTimer()
    hoverIdRef.current = id
    setHoverId(id)
    setTipTop(null)
    tipTimer.current = ctx.timer.timeout(() => {
      tipTimer.current = null
      updateTipTop()
    }, 400)
  }

  function rowLeave() {
    clearTipTimer()
    hoverIdRef.current = null
    setHoverId(null)
    setTipTop(null)
  }

  function onPanelScroll() {
    const box = scrollBoxRef.current
    if (box !== null) setPanelScroll(box.scrollTop)
    if (tipTimer.current === null) updateTipTop()
  }

  // 自制滚动条：点轨道跳转 / 按住拖动（无任何三角按钮，可滑到最底）
  function trackPointerDown(e) {
    const box = scrollBoxRef.current
    const track = trackRef.current
    if (box === null || track === null) return
    const apply = (clientY) => {
      const rect = track.getBoundingClientRect()
      if (rect.height === 0) return
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
      const target = Math.round(ratio * Math.max(0, box.scrollHeight - box.clientHeight))
      box.scrollTop = target
      setPanelScroll(target)
    }
    e.preventDefault()
    apply(e.clientY)
    const move = (ev) => apply(ev.clientY)
    const up = () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
  }

  // 滚轮（轨道）：最多 10 条；行越少每行节距越大（27~60px），轨道最低 150px
  const shown = Math.min(messages.length, 10)
  const P = shown <= 1 ? 27 : Math.max(27, Math.min(60, Math.round(238 / (shown - 1))))
  const panelH = 24 + P * Math.min(messages.length, 10)
  const spacerH = Math.max(150, shown <= 1 ? 150 : (shown - 1) * P + 2)
  const contentH = 24 + messages.length * P
  const maxScroll = Math.max(0, contentH - panelH)
  const effScroll = panelScroll === null ? maxScroll : Math.max(0, Math.min(panelScroll, maxScroll))
  // 横杠 = 展开面板视口的映射：横杠垂直居中于所在行，与文字中心对齐
  const barItems = messages
    .map((m, i) => ({ m, top: i * P - effScroll + 4 + (P - 2) / 2 }))
    .filter((b) => b.top >= -2 && b.top <= panelH - 1)
  const trackH = Math.max(0, panelH - 24)
  const thumbH = Math.max(20, Math.min(trackH, (trackH * trackH) / Math.max(1, contentH)))
  const scrollRatio = maxScroll > 0 ? effScroll / maxScroll : 0
  const thumbTop = scrollRatio * Math.max(0, trackH - thumbH)
  const tipMsg = hoverId === null ? null : msgsRef.current.find((m) => m.id === hoverId)

  return React.createElement(
    'div',
    {
      className: 'navigator-wrapper' + (messages.length === 0 ? ' nav-empty' : ''),
      onMouseEnter: enter,
      onMouseLeave: leave,
    },
    React.createElement('div', { className: 'navigator-bar', style: { height: spacerH } }),
    React.createElement(
      'div',
      { className: 'navigator-bars', style: { height: panelH } },
      barItems.map((b) =>
        React.createElement('div', {
          key: b.m.id,
          className: 'node' + (activeId === b.m.id ? ' active' : '') + (hoverId === b.m.id ? ' hovered' : ''),
          style: { top: b.top },
          onClick: () => {
            scrollToMessage(b.m.id)
          },
          onMouseEnter: () => rowEnter(b.m.id),
          onMouseLeave: rowLeave,
        }),
      ),
    ),
    open
      ? React.createElement(
          'div',
          { className: 'navigator-panel' + (fading ? ' nav-closing' : ''), ref: panelRef, style: { height: panelH } },
          React.createElement(
            'div',
            { className: 'navigator-scroll', onScroll: onPanelScroll, ref: scrollBoxRef },
            messages.map((m) =>
              React.createElement(
                'div',
                {
                  key: m.id,
                  className: 'message-item' + (activeId === m.id ? ' selected' : ''),
                  style: { height: P },
                  onClick: () => {
                    scrollToMessage(m.id)
                  },
                  onMouseEnter: () => rowEnter(m.id),
                  onMouseLeave: rowLeave,
                  ref: (node) => {
                    if (node === null) rowEls.current.delete(m.id)
                    else rowEls.current.set(m.id, node)
                  },
                },
                React.createElement('div', { className: 'preview' }, m.content),
              ),
            ),
          ),
          React.createElement('div', { className: 'panel-fade-top' }),
          React.createElement('div', { className: 'panel-fade-bottom' }),
          React.createElement(
            'div',
            { className: 'nav-scroll-track', ref: trackRef, onPointerDown: trackPointerDown },
            React.createElement('div', { className: 'nav-scroll-thumb', style: { top: thumbTop, height: thumbH } }),
          ),
          hoverId !== null && tipTop !== null && tipMsg !== null
            ? React.createElement(
                'div',
                { className: 'tooltip', style: { top: tipTop } },
                clampText(tipMsg.content, 5),
              )
            : null,
        )
      : null,
  )
}

return {
  inject: ['timer'],
  apply(ctx) {
    const slots = ctx.get('slots')
    if (slots === undefined) return
    ctx.effect(() => insertCss(NAV_CSS))
    ctx.effect(() => insertCss(BRIDGE_CSS))
    slots.inject('shell.overlay', () =>
      slots.register(
        { name: 'shell.overlay', id: 'conversation-navigator', order: 90 },
        () => React.createElement(NavigatorBridge, { ctx }),
      ),
    )
  },
}

		})();
		module.exports = plugin;
		return module.exports;
	}
});
