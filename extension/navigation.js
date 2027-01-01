(() => {
  const host = document.createElement('div')
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important'
  const root = host.attachShadow({ mode: 'closed' })
  root.innerHTML = `
    <style>
      * { box-sizing:border-box }
      .tag, .bar {
        position:absolute;
        border:1px solid #ffffff52;
        border-top-color:#ffffffa8;
        border-bottom-color:#ffffff29;
        box-shadow:inset 0 1px 1px #ffffff38, inset 0 -1px 2px #ffffff24,
          0 0 0 1px #00000030, 0 2px 5px #00000038;
        transition:opacity 105ms ease-out, transform 105ms ease-out;
      }
      .tag {
        padding:1px 5px; min-width:20px; border-radius:7px;
        text-align:center; color:#101010;
        background:linear-gradient(150deg,#ffffff83,transparent 55%,#c6e2ff45),#e3f1ff91;
        backdrop-filter:blur(6px) saturate(75%);
        font:750 12px/16px ui-monospace,monospace; letter-spacing:.4px;
      }
      .bar {
        right:min(20px,3vw); bottom:20px; display:flex; align-items:center; gap:11px;
        padding:10px 13px 10px 18px; min-height:54px; border-radius:30px;
        width:min(370px,94vw); color:#111; font:13px/20px system-ui;
        pointer-events:auto; backdrop-filter:blur(24px) saturate(75%);
        background:
          radial-gradient(ellipse 45% 90% at 5% 0%,#ffffff65,transparent),
          radial-gradient(ellipse 50% 85% at 95% 110%,#c3dfff42,transparent),
          linear-gradient(#ffffff10,transparent 52%),#e5f1ff94;
        box-shadow:inset 0 1px 2px #ffffff35,inset 0 -2px 4px #ffffff33,
          0 0 0 1px #00000030,0 4px 10px #00000022,0 14px 36px #00000030;
        transition-duration:135ms;
      }
      svg { color:#162438; flex:none }
      input { flex:1; min-width:0; outline:none; border:none; background:none;
        color:inherit; caret-color:#162438; font:15px system-ui }
      input::placeholder, output { color:#292929 }
      output { font-variant-numeric:tabular-nums; white-space:nowrap; margin-right:5px }
      span:empty, output:empty { display:none }
      span {
        color:#111111; font-weight:600; white-space:nowrap;
        padding:4px 10px; border-radius:20px; background:#d3e9ff38;
        box-shadow:inset 0 0 0 1px #ffffff72,inset 0 1px 1px #ffffff38;
        transition:opacity 105ms ease-out;
      }
      @starting-style {
        .tag, .bar, span { opacity:0 }
        .tag, .bar { transform:translateY(2px) }
      }
      :host([inert]) :is(.tag,.bar) {
        opacity:0; transform:translateY(1px);
        transition:opacity 140ms ease-in-out; transform:none; pointer-events:none;
      }
      @media(prefers-reduced-transparency:reduce) {
        .tag,.bar { backdrop-filter:none }
        .tag { background:#edf6ff }
        .bar { background:#eaf3ff }
      }
      @media(prefers-reduced-motion:reduce) { * { transition:none!important } }
    </style>
    <div class="tags"></div>
    <div class="bar">
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="8" cy="8" r="6"/><path d="M13 13L19 19"/>
      </svg>
      <input aria-label="Find on page" placeholder="Find on page" autocomplete="off" spellcheck="false">
      <output></output><span></span>
    </div>`
  const tags = root.querySelector('.tags')
  const bar = root.querySelector('.bar')
  const input = root.querySelector('input')
  const count = root.querySelector('output')
  const action = root.querySelector('span')
  let mode, hints, prefix, newTab, results, index, previousFocus, lastG = 0

  let removalTimer
  function detach() {
    clearTimeout(removalTimer)
    host.remove()
    tags.replaceChildren()
    host.inert = false
  }

  function close() {
    const searching = mode === 'find'
    mode = null
    host.inert = true
    if (searching) input.blur()
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) detach()
    else removalTimer = setTimeout(detach, 180)
    hints = results = null
    CSS.highlights.delete('neovimium-results')
    CSS.highlights.delete('neovimium-current')
    if (searching && previousFocus?.isConnected) previousFocus.focus({ preventScroll:true })
  }

  function follow(link, background) {
    close()
    if (background) chrome.runtime.sendMessage({ href:link.href })
    else link.click()
  }

  function showHints(shift) {
    const alphabet = 'asdfghjklqwertyuiopzxcvbnm'
    hints = []
    for (const link of document.querySelectorAll('a[href]')) {
      if (!(link instanceof HTMLAnchorElement) || !link.checkVisibility({checkOpacity:true})) continue
      for (const r of link.getClientRects()) {
        const x = Math.max(0,r.left), y = Math.max(0,r.top)
        const w = Math.min(innerWidth,r.right)-x, h = Math.min(innerHeight,r.bottom)-y
        if (w <= 0 || h <= 0 || !link.contains(document.elementFromPoint(x+w/2,y+h/2))) continue
        hints.push({link,x,y})
        break
      }
    }
    if (!hints.length) return
    mode = 'hint'
    prefix = ''
    newTab = shift
    bar.style.display = 'none'
    const length = Math.max(1, Math.ceil(Math.log(hints.length)/Math.log(alphabet.length)))
    hints.forEach((hint,i) => {
      let code = ''
      for (let j=0;j<length;j++) {
        code = alphabet[i % alphabet.length] + code
        i = Math.floor(i/alphabet.length)
      }
      const tag = document.createElement('div')
      tag.className = 'tag'
      tag.style.left = Math.max(1, Math.min(innerWidth-36,hint.x-9))+'px'
      tag.style.top = Math.max(1, Math.min(innerHeight-21,hint.y-16))+'px'
      tag.textContent = code.toUpperCase()
      Object.assign(hint,{code,tag})
      tags.append(tag)
    })
    document.documentElement.append(host)
  }

  function select(delta) {
    const n = results.length
    index = n ? (index+delta+n)%n : 0
    count.textContent = input.value ? (n ? (index+1)+' / '+n : 'No matches') : ''
    const current = results[index]
    action.textContent = current?.link ? 'Open ↵' : ''
    CSS.highlights.delete('neovimium-current')
    if (!current) return
    const highlight = new Highlight(current.range)
    highlight.priority = 1
    CSS.highlights.set('neovimium-current', highlight)
    const rect = current.range.getBoundingClientRect()
    if (rect.top < 60 || rect.bottom > innerHeight-85 || rect.left < 0 || rect.right > innerWidth) {
      current.range.startContainer.parentElement.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
      const target = current.range.getBoundingClientRect()
      if (target.top < 0 || target.bottom > innerHeight-85)
        window.scrollBy({top:target.top-innerHeight/2,behavior:'instant'})
    }
  }

  input.oninput = () => {
    results = []
    index = 0
    const matches = new Highlight()
    if (input.value) {
      const pattern = new RegExp(input.value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi')
      const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
      for (let node; (node=walker.nextNode());) {
        const parent = node.parentElement
        if (parent.closest('script,style,noscript,textarea,select,[inert]')) continue
        for (const hit of node.data.matchAll(pattern)) {
          const range = new Range()
          range.setStart(node,hit.index)
          range.setEnd(node,hit.index+hit[0].length)
          if (!range.getClientRects().length || getComputedStyle(parent).visibility !== 'visible') continue
          const link = parent.closest('a[href]')
          results.push({range,link:link instanceof HTMLAnchorElement ? link : null})
          matches.add(range)
        }
      }
    }
    CSS.highlights.set('neovimium-results',matches)
    select(0)
  }

  window.addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.key === 'Shift') return
    const key = e.key
    const consume = () => { e.preventDefault(); e.stopImmediatePropagation() }
    if (mode === 'find') {
      e.stopImmediatePropagation()
      if (!['Escape','Enter','ArrowDown','ArrowUp','Tab'].includes(key)) return
      consume()
      if (key === 'Escape') return close()
      const link = results[index]?.link
      if (key === 'Enter' && link) return follow(link,e.shiftKey)
      return select(key === 'ArrowUp' || (key !== 'ArrowDown' && e.shiftKey) ? -1 : 1)
    }
    if (mode === 'hint') {
      consume()
      if (key === 'Escape') return close()
      if (key === 'Backspace') prefix = prefix.slice(0,-1)
      else if (/^[a-z]$/i.test(key)) {
        prefix += key.toLowerCase()
        newTab ||= e.shiftKey
      } else return
      const remaining = hints.filter(h => h.code.startsWith(prefix))
      if (!remaining.length) return close()
      if (remaining[0].code === prefix) return follow(remaining[0].link,newTab)
      for (const h of hints) {
        h.tag.hidden = !h.code.startsWith(prefix)
        h.tag.textContent = h.code.slice(prefix.length).toUpperCase()
      }
      return
    }
    const target = e.composedPath()[0]
    if (target.isContentEditable || target.closest?.('input,textarea,select,[role=textbox],[role=combobox]') || document.designMode === 'on') return
    const gg = key === 'g' && Date.now()-lastG < 650
    lastG = key === 'g' && !gg ? Date.now() : 0
    if (!['g','G','j','k','d','u','h','l','f','F','/'].includes(key)) return
    consume()
    if (host.inert) detach()
    if (key === 'f' || key === 'F') return showHints(e.shiftKey)
    if (key === '/') {
      previousFocus = document.activeElement
      mode = 'find'
      results = []
      index = 0
      input.value = count.textContent = action.textContent = ''
      bar.style.display = ''
      document.documentElement.append(host)
      input.focus({preventScroll:true})
      return
    }
    const behavior = matchMedia('(prefers-reduced-motion:reduce)').matches || e.repeat ? 'instant' : 'smooth'
    if (gg || key === 'G') window.scrollTo({top:gg ? 0 : document.scrollingElement.scrollHeight,behavior})
    else if (key !== 'g') window.scrollBy({
      top:({j:80,k:-80,d:innerHeight/2,u:-innerHeight/2})[key] || 0,
      left:({h:-80,l:80})[key] || 0,behavior
    })
  },true)

  window.addEventListener('scroll', () => { if (mode === 'hint') close() },true)
  window.addEventListener('resize', () => { if (mode === 'hint') close() })
  window.addEventListener('pointerdown', e => { if (mode && !e.composedPath().includes(host)) close() },true)
  window.addEventListener('blur', () => { if (mode) close() })
})()
