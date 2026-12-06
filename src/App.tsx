import { useEffect, useMemo, useState } from 'react'
import { DISCOVERIES, type Discovery } from './data/discoveries.ts'
import {
  GAIA_ARCHIVE_URL,
  KIND_LABEL,
  dayNumberFromKey,
  discoveryForKey,
  distanceLy,
  esaSkyUrl,
  formatDateKey,
  formatLy,
  keyStat,
  shareLine,
  skyCutoutUrl,
  story,
  utcDateKey,
  xIntentUrl,
} from './lib/astro.ts'
import { liveStreak, loadPassport, unlockDate, type Passport } from './lib/passport.ts'
import { downloadCalendarReminder, enableDailyNotification, maybeNotifyToday, notificationPref } from './lib/reminder.ts'
import { Button } from './components/ui/button.tsx'
import { Sheet } from './components/ui/sheet.tsx'

const SOLAR_SYSTEM = 'https://sistema-solar-two-livid.vercel.app'

export default function App() {
  const todayKey = useMemo(() => utcDateKey(), [])
  const todayDay = dayNumberFromKey(todayKey)
  const todayObject = discoveryForKey(todayKey)
  const appUrl = `${window.location.origin}${window.location.pathname}`

  const [passport, setPassport] = useState<Passport>(() => loadPassport())
  const [extra, setExtra] = useState<number | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [passportOpen, setPassportOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [notifyState, setNotifyState] = useState(notificationPref)

  const viewingToday = extra == null
  const object = viewingToday ? todayObject : DISCOVERIES[extra]
  const paragraphs = story(object)
  const lightYears = distanceLy(object.parallaxMas)
  const streak = liveStreak(passport, todayKey)
  const tweet = shareLine(viewingToday ? todayDay : null, object)
  const xUrl = xIntentUrl(tweet, appUrl)

  useEffect(() => {
    setPassport(unlockDate(todayKey, loadPassport()))
    maybeNotifyToday(todayKey, `Day ${todayDay}: ${todayObject.name} is ready in Gaia Daily.`)
  }, [todayKey, todayDay, todayObject.name])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  function discoverAnother() {
    setExpanded(false)
    setExtra((current) => {
      const start = current ?? DISCOVERIES.findIndex((item) => item.id === todayObject.id)
      return (start + 1) % DISCOVERIES.length
    })
  }

  async function copyCard(target: Discovery, day: number | null) {
    const text = `${shareLine(day, target)}\n${appUrl}`
    try {
      await navigator.clipboard.writeText(text)
      setToast('Copied the discovery card')
    } catch {
      setToast(text)
    }
  }

  async function remind() {
    const result = await enableDailyNotification(todayKey)
    setNotifyState(result)
    if (result === 'granted') setToast('Notifications are on for when you open Gaia Daily')
    else if (result === 'denied') setToast('Notifications are blocked in this browser')
    else setToast('This browser does not offer notifications. Use the calendar file instead.')
  }

  return (
    <div className="stage">
      <SkyPhoto key={object.id} object={object} />

      <header className="topbar">
        <div className="brand">
          Gaia Daily
          <div className="brand-kicker">One new star every day</div>
        </div>
        <div className="top-actions">
          <div className="pill">#{todayDay}</div>
          <div className="streak" aria-label={`${streak} day streak`}>
            <StarIcon />
            {streak}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Discovery passport"
            aria-pressed={passportOpen}
            onClick={() => setPassportOpen(true)}
          >
            <PassportIcon />
          </button>
        </div>
      </header>

      <aside className={expanded ? 'dock expanded' : 'dock'}>
        <div className="dock-bar">
          <button type="button" className="dock-id" onClick={() => setExpanded((open) => !open)}>
            <span className="kicker">{viewingToday ? `Day ${todayDay}` : 'Catalog'}</span>
            <strong>{object.name}</strong>
            <span className="keystat">{keyStat(object)}</span>
          </button>
          <div className="dock-actions">
            <a className="btn btn-gold" href={xUrl} target="_blank" rel="noreferrer">
              Share on X
            </a>
            <button type="button" className="btn btn-tiny copy-inline" onClick={() => void copyCard(object, viewingToday ? todayDay : null)}>
              Copy
            </button>
            <button type="button" className="btn btn-tiny" onClick={discoverAnother}>
              Discover another
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-expanded={expanded}
              aria-label={expanded ? 'Hide details' : 'Show details'}
              onClick={() => setExpanded((open) => !open)}
            >
              <ChevronIcon open={expanded} />
            </button>
          </div>
        </div>

        {expanded && (
          <div className="dock-body">
            <div className="meta-row">
              <span className="type-pill">{KIND_LABEL[object.kind]}</span>
              {object.constellation && <span className="constellation">{object.constellation}</span>}
            </div>
            <dl className="stats">
              {lightYears != null && (
                <div>
                  <dt>Distance</dt>
                  <dd>{formatLy(lightYears)} ly</dd>
                </div>
              )}
              {object.gMag != null && (
                <div>
                  <dt>G magnitude</dt>
                  <dd>{object.gMag.toFixed(3)}</dd>
                </div>
              )}
              {object.pmMasYr != null && (
                <div>
                  <dt>Proper motion</dt>
                  <dd>{Math.round(object.pmMasYr).toLocaleString('en-US')} mas/yr</dd>
                </div>
              )}
              {object.massSun != null && (
                <div>
                  <dt>Black hole</dt>
                  <dd>{object.massSun}× Sun</dd>
                </div>
              )}
              {object.spectralClass && (
                <div>
                  <dt>Spectrum</dt>
                  <dd>{object.spectralClass}</dd>
                </div>
              )}
              {object.parallaxMas != null && (
                <div>
                  <dt>Parallax</dt>
                  <dd>{object.parallaxMas.toFixed(2)} mas</dd>
                </div>
              )}
            </dl>
            <p className="source">
              Gaia DR4{' '}
              <a href={esaSkyUrl(object)} target="_blank" rel="noreferrer">
                {object.sourceId}
              </a>
              <span> · </span>
              <a href={GAIA_ARCHIVE_URL} target="_blank" rel="noreferrer">
                ESA Gaia Archive
              </a>
            </p>
            <p className="coords">
              RA {object.ra.toFixed(5)}° · Dec {object.dec.toFixed(5)}°
              {object.coord === 'healpix' ? ' · HEALPix cell of this source id' : ''}
            </p>
            <div className="story">
              <p>{paragraphs[0]}</p>
              <p>{paragraphs[1]}</p>
            </div>
            <div className="actions">
              {!viewingToday && (
                <Button variant="tiny" onClick={() => { setExtra(null); setExpanded(false) }}>
                  Back to today
                </Button>
              )}
              <Button variant="tiny" onClick={() => void copyCard(object, viewingToday ? todayDay : null)}>
                Copy
              </Button>
              <Button variant="tiny" onClick={() => setPassportOpen(true)}>
                Passport · {streak}
              </Button>
              <Button variant="tiny" onClick={downloadCalendarReminder}>
                Daily reminder
              </Button>
              <Button variant="tiny" onClick={() => void remind()}>
                {notifyState === 'granted' ? 'Notifications on' : 'Notify me'}
              </Button>
            </div>
            <p className="cite">
              Data: ESA Gaia DR4, extracted from gaiadr4.gaia_source. Sky photographs: DSS2 color via CDS HiPS.{' '}
              <a href={SOLAR_SYSTEM} target="_blank" rel="noreferrer">
                Tiny Worlds · 3D Solar System
              </a>
            </p>
          </div>
        )}
      </aside>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <Sheet
        open={passportOpen}
        onOpenChange={setPassportOpen}
        title="Discovery Passport"
        description="Your streak and the days you have opened. Stored on this device."
      >
        <div className="stat-row">
          <div className="stat-block">
            <span className="hint">Day streak</span>
            <b>{streak}</b>
          </div>
          <div className="stat-block">
            <span className="hint">Discovered</span>
            <b>{passport.unlocked.length}</b>
          </div>
        </div>
        <a className="btn btn-gold sheet-share" href={xIntentUrl(shareLine(todayDay, todayObject), appUrl)} target="_blank" rel="noreferrer">
          Share on X
        </a>
        <div className="day-list">
          {[...passport.unlocked].reverse().map((dateKey) => {
            const saved = discoveryForKey(dateKey)
            return (
              <button
                key={dateKey}
                type="button"
                className="day-row"
                onClick={() => {
                  const index = DISCOVERIES.findIndex((item) => item.id === saved.id)
                  const todayIndex = DISCOVERIES.findIndex((item) => item.id === todayObject.id)
                  setExtra(index === todayIndex ? null : index)
                  setExpanded(false)
                  setPassportOpen(false)
                }}
              >
                <strong>
                  Day {dayNumberFromKey(dateKey)} · {saved.name}
                </strong>
                <small>
                  {formatDateKey(dateKey)} · {KIND_LABEL[saved.kind]}
                </small>
              </button>
            )
          })}
        </div>
        <div className="sheet-links">
          <a href={SOLAR_SYSTEM} target="_blank" rel="noreferrer">
            Tiny Worlds · 3D Solar System
          </a>
          <p className="cite">Data: ESA Gaia Archive / published astronomical catalogs.</p>
        </div>
      </Sheet>
    </div>
  )
}

function SkyPhoto({ object }: { object: Discovery }) {
  const [failed, setFailed] = useState(false)
  const src = skyCutoutUrl(object)
  return (
    <figure className="sky">
      {failed ? (
        <div className="sky-fallback" role="status">
          The survey cutout did not load. RA {object.ra.toFixed(4)}°, Dec {object.dec.toFixed(4)}°.
        </div>
      ) : (
        <img
          src={src}
          alt={`Digitized Sky Survey color field centered on ${object.name}`}
          width={800}
          height={800}
          onError={() => setFailed(true)}
        />
      )}
      <figcaption>DSS2 color · CDS / Aladin HiPS</figcaption>
    </figure>
  )
}

function StarIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path fill="currentColor" d="M6 .6 7.1 4.4 11 4.6 8 6.9 9 10.6 6 8.6 3 10.6 4 6.9 1 4.6 4.9 4.4Z" />
    </svg>
  )
}

function PassportIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <rect x="3" y="2" width="12" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 5.2 9.7 7.2h2.1L10.2 8.4l.6 2-1.8-1.2-1.8 1.2.6-2L6.2 7.2h2.1Z" fill="currentColor" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined }}>
      <path d="M3 10.2 8 5.8l5 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}
