import { useEffect, useRef } from 'react'

type TurnstileApi = { render: (target: HTMLElement, options: { sitekey: string; callback: (token: string) => void; 'expired-callback'?: () => void; 'error-callback'?: () => void; theme?: 'light' | 'dark' }) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: TurnstileApi } }

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '0x4AAAAAAG_46gjRW9rlgYD2'

export default function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null)
  const callback = useRef(onToken)
  useEffect(() => { callback.current = onToken }, [onToken])
  useEffect(() => {
    let widgetId = ''
    let cancelled = false
    const render = () => {
      if (cancelled || !container.current || !window.turnstile || widgetId) return
      widgetId = window.turnstile.render(container.current, {
        sitekey: SITE_KEY,
        theme: 'light',
        callback: token => callback.current(token),
        'expired-callback': () => callback.current(''),
        'error-callback': () => callback.current(''),
      })
    }
    if (window.turnstile) render()
    else {
      let script = document.querySelector<HTMLScriptElement>('script[data-shulehub-turnstile]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.defer = true
        script.dataset.shulehubTurnstile = 'true'
        document.head.appendChild(script)
      }
      script.addEventListener('load', render)
      const interval = window.setInterval(render, 250)
      return () => { cancelled = true; script?.removeEventListener('load', render); window.clearInterval(interval); if (widgetId) window.turnstile?.remove(widgetId) }
    }
    return () => { cancelled = true; if (widgetId) window.turnstile?.remove(widgetId) }
  }, [])
  return <div className="sh-turnstile-wrap"><div ref={container}/></div>
}
