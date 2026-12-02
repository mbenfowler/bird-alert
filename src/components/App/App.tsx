import { Suspense, useEffect, useRef, type ReactElement } from 'react'
import { lazyWithReload as lazy } from '../../lazyRetry'
import RouteError from '../RouteError/RouteError'
import { Routes, Route, useNavigate, useLocation, useNavigationType, Link } from 'react-router'
import { CHANNEL, decidePending, pollInterval, samePath, takePendingOpen, type LatestPush, type PendingTrigger } from '../../notificationHandoff'
import { ackPendingPush, getPendingPush, postPushTrace } from '../../apiCalls'
import type { PendingPush } from '../../types'

// Which build is running, for the notification trace.
const APP_BUILD = '2026-10-22.9'
import { toast, ToastContainer } from 'react-toastify'
import InstallNudge from '../InstallNudge/InstallNudge'
import { InviteNudge } from '../InviteFriend/InviteFriend'
import ConfirmNudge from '../ConfirmNudge/ConfirmNudge'
import PushAsk from '../PushAsk/PushAsk'
import EbirdCredit from '../EbirdCredit/EbirdCredit'
import PullToRefresh from '../PullToRefresh/PullToRefresh'
import { prefersReducedMotion } from '../../routeDraw'
import { checkThisDevice, deviceId, lastAskReason } from '../../hooks/usePushNotifications'
import { offerRestore } from '../../pushAsk'
import { isIOS } from '../../install'
import { soundTheAlarm } from '../../alertMode'
import { kindFor } from '../../alertSounds'
import { noteFreshAlert } from '../../freshAlerts'
import { useSessionQuery } from '../../hooks/queries'
import './App.css'
import Login from '../Login/Login'
import Nav from '../Nav/Nav'
import Home from '../Home/Home'
import NotFound from '../NotFound/NotFound'
import { LoadingState } from '../Loading/Loading'
import { OfflineSignIn, SyncBadge } from '../Offline/Offline'
import { useTranslation } from 'react-i18next'
import { applyLocale, noteLocale, t } from '../../i18n'
import { forgetJoin, pendingJoin } from '../Events/pendingJoin'
import { forgetNext, loginTo, storedNext } from '../../returnTo'
import { useScrollMemory } from '../../pageMemory'

// Everything off the main path loads on demand, keeping the first visit light.
const Saved = lazy(() => import('../Saved/Saved'))
const LifeListPage = lazy(() => import('../LifeListPage/LifeListPage'))
const Settings = lazy(() => import('../Settings/Settings'))
const EmailConfirm = lazy(() => import('../EmailConfirm/EmailConfirm'))
const Unsubscribe = lazy(() => import('../Unsubscribe/Unsubscribe'))
const PassReset = lazy(() => import('../PassReset/PassReset'))
const Sighting = lazy(() => import('../Sighting/Sighting'))
const MapPage = lazy(() => import('../MapPage/MapPage'))
const AlertSightings = lazy(() => import('../AlertSightings/AlertSightings'))
const GoPage = lazy(() => import('../WhereToGo/GoPage'))
const Landing = lazy(() => import('../Landing/Landing'))
const Shared = lazy(() => import('../Shared/Shared'))
const JoinEvent = lazy(() => import('../Events/JoinEvent'))
const EventView = lazy(() => import('../Events/EventView'))
const EventTally = lazy(() => import('../Events/EventTally'))
const EventLog = lazy(() => import('../Events/EventLog'))
const EventsPage = lazy(() => import('../Events/EventsPage'))
const EventNew = lazy(() => import('../Events/EventNew'))
const EventDetail = lazy(() => import('../Events/EventDetail'))
const RecapPage = lazy(() => import('../Recap/RecapPage'))
const Onboarding = lazy(() => import('../Onboarding/Onboarding'))

// Routes reachable without a session. Everything else redirects to /login once we know there is no user.
const PUBLIC_PATH_PREFIXES = ['/login', '/reset/', '/confirm/', '/unsubscribe/', '/share/', '/events/join/', '/events/view/', '/recap/']
// Pages about the account alone; every other page is built from eBird's sightings and credits it.
const NO_EBIRD_DATA = new Set(['login', 'settings', 'reset', 'confirm', 'unsubscribe'])

/** The service worker's version, asked over a message channel; null when there is none or it doesn't answer. */
const workerVersion = (worker: ServiceWorker | null | undefined) => new Promise<string | null>((resolve) => {
  if (!worker) return resolve(null)
  const channel = new MessageChannel()
  const timer = setTimeout(() => resolve(null), 1500)
  channel.port1.onmessage = (event) => { clearTimeout(timer); resolve(typeof event.data === 'string' ? event.data : null) }
  try { worker.postMessage({ type: 'sw-version' }, [channel.port2]) } catch { clearTimeout(timer); resolve(null) }
})

/** What this device's push looks like right now, to the owner's notification trace (POST /api/push/trace). */
const tracePushHealth = async (result: string) => {
  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null
  const registration = await sw?.getRegistration().catch(() => undefined)
  const subscription = await registration?.pushManager?.getSubscription().catch(() => null)
  void postPushTrace({
    event: 'app-load', source: 'app', bundle: APP_BUILD, deviceId: deviceId(), result,
    permission: 'Notification' in window ? Notification.permission : 'unsupported',
    hasSubscription: Boolean(subscription), registration: Boolean(registration),
    swVersion: await workerVersion(registration?.active ?? sw?.controller),
    standalone: window.matchMedia('(display-mode: standalone)').matches
  })
}

const App = () => {
  const session = useSessionQuery()
  // undefined while the cookie is being checked; null only when the server said 401. With no signal
  // the last known account (kept on the device) stays signed in, and is checked again once online.
  const user = session.data
  // Never signed in on this device and the check couldn't reach the server: nothing to show yet.
  const sessionUnknown = user === undefined && session.isError
  // Bird names follow the person's language from the first render on; the page's words switch with it.
  const locale = user?.locale ?? null
  noteLocale(locale)
  const { i18n } = useTranslation()
  useEffect(() => { void applyLocale(locale) }, [locale])

  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  // useNavigate hands out a new function on every route change; the hand-off effect must not restart with it.
  const navigateRef = useRef(navigate)
  useEffect(() => { navigateRef.current = navigate }, [navigate])

  // The front door is public too: someone without an account sees the splash page there.
  const isPublicPath = pathname === '/' || PUBLIC_PATH_PREFIXES.some(prefix => pathname.startsWith(prefix))
  // A new page starts at the top. Back/forward (POP) and in-place swaps (REPLACE, used when a pin
  // on a sighting's map picks another report) keep the reader where they were. A link to a part of
  // a page (an event's #scouting) leaves the scrolling to that page.
  const navigationType = useNavigationType()
  useEffect(() => {
    if (navigationType === 'PUSH' && !window.location.hash) window.scrollTo(0, 0)
  }, [pathname, navigationType])
  // Back to a page (POP) finds it scrolled where it was left.
  useScrollMemory()

  // Moving to another page fades the new one in (a sighting swapping for another stays put). An
  // animation on the element, not a remount, so nothing reloads; opacity only, since a transform
  // would knock the pages' fixed and sticky parts loose while it runs. Reduced motion: no fade.
  const routeView = useRef<HTMLDivElement>(null)
  const section = pathname.split('/')[1] ?? ''
  const firstSection = useRef(section)
  useEffect(() => {
    const el = routeView.current
    if (!el || section === firstSection.current) return
    firstSection.current = section
    el.dataset.lastTransition = `/${section}`
    if (prefersReducedMotion() || !el.animate) return
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }, [section])
  useEffect(() => {
    // Logged out on a page that needs an account: log in, then come back here (?next=, and this tab).
    if (user === null && !isPublicPath) navigate(loginTo(`${pathname}${search}${hash}`), { replace: true })
  }, [user, isPublicPath, navigate, pathname, search, hash])
  // This browser's notifications go to whoever is signed in now, not to whoever turned them on. And
  // a device that had alerts on but lost its subscription (iOS drops a Home Screen app's service worker
  // now and then) gets it back: silently when allowed, else by a one-tap prompt. On load, and on return
  // to the foreground at most every half hour. iPhones report what they found, for the owner's trace.
  const signedInId = user?.id
  useEffect(() => {
    if (!signedInId) return
    let last = 0
    const run = async () => {
      if (Date.now() - last < 30 * 60_000) return
      last = Date.now()
      const result = await checkThisDevice().catch((error: unknown) => `error: ${error instanceof Error ? error.message : String(error)}`)
      if (result === 'ask') offerRestore()
      if (isIOS() || result === 'healed' || result === 'ask') void tracePushHealth(result === 'ask' ? `ask: ${lastAskReason}`.slice(0, 120) : String(result))
    }
    void run()
    const onVisible = () => { if (document.visibilityState === 'visible') void run() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [signedInId])
  // A new account goes through the short setup once. Only an explicit null (setup not yet done)
  // counts: an account the server doesn't mark either way is left alone. Never over an event's own
  // page: someone who just joined from an invite sees the plan first, and setup comes after.
  const needsSetup = Boolean(user) && user?.onboarded_at === null
  useEffect(() => {
    if (needsSetup && pathname !== '/welcome' && !pathname.startsWith('/share/') && !pathname.startsWith('/confirm/') && !pathname.startsWith('/unsubscribe/') && !pathname.startsWith('/events/join/') && !pathname.startsWith('/events/view/') && !/^\/events\/\d+(\/|$)/.test(pathname) && !pathname.startsWith('/recap/')) navigate('/welcome', { replace: true })
  }, [needsSetup, pathname, navigate])
  // Signed in and arrived where the login was taking them (a new account, after its setup): done with it.
  useEffect(() => {
    if (!user || needsSetup) return
    const next = storedNext()
    if (next && next.split('#')[0] === `${pathname}${search}`) forgetNext()
  }, [user, needsSetup, pathname, search])
  // An invite opened before signing in: once signed in (logged in, signed up, by passkey), back to it to join.
  const signedIn = Boolean(user)
  useEffect(() => {
    if (!signedIn || pathname.startsWith('/events/join/')) return
    const token = pendingJoin()
    if (!token) return
    forgetJoin()
    navigate(`/events/join/${encodeURIComponent(token)}`, { replace: true })
  }, [signedIn, pathname, navigate])

  // Push notifications hand off to the page through src/notificationHandoff.ts. The page follows a
  // tap's target on start, on return to the foreground, on a broadcast, or on a short poll while
  // visible, whichever comes first; a push shown while the app is open is also offered as a toast.
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const note = (event: string, detail: Record<string, unknown> = {}) => {
      void postPushTrace({ event, source: 'app', bundle: APP_BUILD, controller: navigator.serviceWorker?.controller?.scriptURL ?? null, visibility: document.visibilityState, path: window.location.pathname, ...detail })
    }
    // A target is followed once, and never offered as a toast when the app is already there or on its way.
    let lastOpened: string | null = null
    // Each alert sounds once on this device, whichever way the page heard of it first.
    // Keyed by title and target (a batch's "/map" repeats every hour), kept for ten minutes.
    const alarmed = new Map<string, number>()
    // A run of pushes (the hourly batch sends several at once) sounds once, for the biggest.
    let burst: string[] = []
    let burstTimer: number | undefined
    const RANK: Record<string, number> = { watchlist: 0, notable: 1, lifer: 1, mega: 2 }
    const alarmFor = (title: string, path: string | null) => {
      const key = `${title}|${path ?? ''}`
      const now = Date.now()
      for (const [k, at] of alarmed) if (now - at > 10 * 60_000) alarmed.delete(k)
      if (alarmed.has(key)) return
      alarmed.set(key, now)
      // The alert bar brings the bird's card in and keeps it pulsing for the hour.
      noteFreshAlert(path, now)
      burst.push(title)
      window.clearTimeout(burstTimer)
      burstTimer = window.setTimeout(() => {
        const loudest = burst.reduce((best, next) => (RANK[kindFor(next)] > RANK[kindFor(best)] ? next : best))
        burst = []
        note('app-alarm', { title: loudest })
        soundTheAlarm(loudest)
      }, 1500)
    }
    const here = () => window.location.pathname + window.location.search + window.location.hash
    const go = (path: string | null, via: string) => {
      if (!path || cancelled || path === lastOpened) return
      lastOpened = path
      note('app-open', { via, target: path })
      // Marked as an alert's landing, so a rare bird opened from one can count as a happy moment.
      navigateRef.current(path, { state: { fromPush: true } })
    }
    const offer = (push: LatestPush | null, via: string) => {
      if (!push || cancelled || document.visibilityState !== 'visible') return
      if (push.path === lastOpened || push.path === here()) return
      note('app-toast', { via, target: push.path })
      // Once per alert, however many times it is offered.
      alarmFor(push.title, push.path)
      // On iPhone the system banner is a dead end while the app is open, so this toast is the way in; give it time.
      toast(t('app.pushToast', { title: push.title }), { toastId: push.path, position: 'top-center', autoClose: 20000, closeOnClick: true, onClick: () => navigateRef.current(push.path, { state: { fromPush: true } }) })
    }
    // The worker's own records and messages are instant where they work (desktop); the toast itself
    // comes only from the server, so it can never race a navigation to the same page.
    const check = () => {
      if (document.visibilityState !== 'visible') return
      void takePendingOpen().then((path) => go(path, 'poll'))
    }
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: unknown; url?: unknown } | null
      // Answered, so the worker doesn't reload the page under an alert that is still sounding.
      if (data && data.type === 'open') { void takePendingOpen(); go(samePath(data.url), 'message'); event.ports[0]?.postMessage('routed') }
      // The worker tells every open page the moment a push arrives, even one in a background tab
      // (which never asks the server), so a desktop left open behind other windows still sounds.
      if (data && data.type === 'push' && typeof (data as { title?: unknown }).title === 'string') {
        alarmFor((data as { title: string }).title, samePath(typeof data.url === 'string' ? data.url : null))
      }
    }
    // The server knows about every push it sent and every tap the worker reported, which is the
    // only route that reaches an open iPhone app. Polled while visible: quickly after a push.
    let serverTimer: number | undefined
    const askServer = async (trigger: PendingTrigger, via: string = trigger) => {
      if (cancelled || document.visibilityState !== 'visible') return
      let push: PendingPush | null
      try { push = (await getPendingPush()).push } catch { push = null }
      if (cancelled) return
      const decision = decidePending(push, Date.now(), trigger)
      if (trigger === 'foreground' && push && !push.openedAt) note('app-foreground', { via, decision })
      if (decision === 'open' && push) { void ackPendingPush({ opened: true }); go(samePath(push.url), `server-${via}`) }
      else if (decision === 'offer' && push) { const path = samePath(push.url); if (path) { void ackPendingPush({ offered: true }); offer({ title: push.title, path }, 'server') } }
      window.clearTimeout(serverTimer)
      serverTimer = window.setTimeout(() => { void askServer('poll') }, pollInterval(push))
    }
    // Launch, return from the background, and window focus all count as the app being brought forward.
    const onVisible = () => { if (document.visibilityState === 'visible') void askServer('foreground', 'visible') }
    const onFocus = () => { void askServer('foreground', 'focus') }
    check()
    void askServer('foreground', 'start')
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    const timer = window.setInterval(check, 1500)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    navigator.serviceWorker?.addEventListener('message', onMessage)
    let channel: BroadcastChannel | null = null
    try { channel = new BroadcastChannel(CHANNEL); channel.onmessage = onMessage } catch { channel = null }
    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.clearTimeout(serverTimer)
      window.clearTimeout(burstTimer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
      navigator.serviceWorker?.removeEventListener('message', onMessage)
      channel?.close()
    }
  }, [userId])

  // Gate an element on having a user. While the session is being checked, show a spinner.
  const requireUser = (element: ReactElement) => {
    if (sessionUnknown) return <OfflineSignIn retry={() => void session.refetch()} />
    if (user === undefined) return <div className='spinner'></div>
    if (user === null) return null
    return element
  }

  const home = user?.location
    ? <Home />
    : <section id='init'>
        <p id='initText'>{t('app.setLocation')}</p>
        <Link to='/settings'><button className='navigate-button'>{t('app.goSettings')}</button></Link>
      </section>

  return (
    <>
      <Nav />
      <main className="App">
        <ConfirmNudge />
        {user && <SyncBadge />}
        {/* Keyed by language, so a change of language redraws every page in it. */}
        <div className='route-view' ref={routeView} key={`${locale ?? ''}|${i18n.language}`}>
        <RouteError resetKey={pathname}>
        <Suspense fallback={<LoadingState />}>
        <Routes>
          <Route path='/' element={user === null ? <Landing /> : requireUser(home)} />
          <Route path='/login' element={<Login />} />
          <Route path='/saved' element={requireUser(<Saved />)} />
          <Route path='/life-list' element={requireUser(<LifeListPage />)} />
          <Route path='/settings' element={requireUser(<Settings />)} />
          <Route path='/map' element={requireUser(<MapPage />)} />
          <Route path='/sighting/:code/:subId' element={requireUser(<Sighting />)} />
          <Route path='/sightings' element={requireUser(<AlertSightings />)} />
          <Route path='/go' element={requireUser(<GoPage />)} />
          <Route path='/share/:kind/:id' element={<Shared />} />
          <Route path='/events/join/:token' element={<JoinEvent />} />
          <Route path='/events/view/:token' element={<EventView />} />
          {/* An event's recap as its share link shows it: no names, no personal spots, no sign-in. */}
          <Route path='/recap/:code' element={<RecapPage />} />
          <Route path='/events/:id/tally' element={requireUser(<EventTally />)} />
          <Route path='/events/:id/log' element={requireUser(<EventLog />)} />
          {/* Scouting reports and event emails link to an event's own page. */}
          <Route path='/events' element={requireUser(<EventsPage />)} />
          <Route path='/events/new' element={requireUser(<EventNew />)} />
          <Route path='/events/:id' element={requireUser(<EventDetail />)} />
          <Route path='/welcome' element={requireUser(<Onboarding />)} />
          <Route path='/reset/:token' element={<PassReset />} />
          <Route path='/unsubscribe/:token' element={<Unsubscribe />} />
          <Route path='/confirm/:token' element={<EmailConfirm />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </RouteError>
        </div>
        {/* The front page credits eBird (and xeno-canto) in its own words. */}
        {!NO_EBIRD_DATA.has(section) && !(section === '' && user === null) && <EbirdCredit />}
        <ToastContainer />
        {user && <PullToRefresh />}
        <div className='alarm-glow' aria-hidden='true' />
        {user && <InstallNudge />}
        {/* After saving a bird, on a device without alerts: a one-time ask to turn them on. */}
        {user && <PushAsk />}
        {/* After a lifer or a rare-bird alert: a one-time, skippable "invite a birding friend". */}
        {user && <InviteNudge />}
      </main>
    </>
  )
}

export default App
