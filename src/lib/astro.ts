import { DISCOVERIES, type Discovery, type DiscoveryKind } from '../data/discoveries.ts'

/** 1 January 2026 UTC is day 1. Everyone shares the UTC date. */
export const EPOCH_UTC = Date.UTC(2026, 0, 1)

const LY_PER_PARSEC = 3.261563777

export const KIND_LABEL: Record<DiscoveryKind, string> = {
  star: 'Star',
  binary: 'Binary system',
  'white-dwarf': 'White dwarf',
  'brown-dwarf': 'Brown dwarf',
  'dormant-black-hole': 'Dormant black hole',
}

export function utcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

export function shiftDateKey(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number)
  const time = Date.UTC(year, month - 1, day) + days * 86400000
  return new Date(time).toISOString().slice(0, 10)
}

export function dayNumberFromKey(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  const utc = Date.UTC(year, month - 1, day)
  return Math.floor((utc - EPOCH_UTC) / 86400000) + 1
}

export function discoveryForDay(day: number): Discovery {
  const count = DISCOVERIES.length
  const index = ((day - 1) % count + count) % count
  return DISCOVERIES[index]
}

export function discoveryForKey(key: string): Discovery {
  return discoveryForDay(dayNumberFromKey(key))
}

export function distanceLy(parallaxMas: number | null): number | null {
  if (parallaxMas == null || parallaxMas <= 0) return null
  return (1000 / parallaxMas) * LY_PER_PARSEC
}

export function formatLy(lightYears: number): string {
  if (lightYears >= 1000) return Math.round(lightYears).toLocaleString('en-US')
  if (lightYears >= 100) return Math.round(lightYears).toLocaleString('en-US')
  if (lightYears >= 10) return lightYears.toFixed(1)
  return lightYears.toFixed(2)
}

export function formatDateKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** Real DSS2 color cutout from the CDS HiPS2FITS service. */
export function skyCutoutUrl(object: Discovery): string {
  const params = new URLSearchParams({
    hips: 'CDS/P/DSS2/color',
    ra: String(object.ra),
    dec: String(object.dec),
    fov: String(object.fov),
    width: '800',
    height: '800',
    format: 'jpg',
  })
  return `https://alasky.cds.unistra.fr/hips-image-services/hips2fits?${params.toString()}`
}

export function esaSkyUrl(object: Discovery): string {
  const target = `${object.ra} ${object.dec}`
  return `https://sky.esa.int/?target=${encodeURIComponent(target)}&hips=DSS2%20color&fov=0.15`
}

export const GAIA_ARCHIVE_URL = 'https://gea.esac.esa.int/archive/'

export function story(object: Discovery): readonly [string, string] {
  const lightYears = distanceLy(object.parallaxMas)
  const place = object.constellation ? ` in ${object.constellation}` : ''
  if (object.kind === 'dormant-black-hole') {
    return [
      `${object.name} is a dormant black hole${place}, and Gaia DR4 refines its mass to ${object.massSun} times the mass of the Sun.`,
      'The photograph is a real Digitized Sky Survey cutout at the companion star’s coordinates, because the black hole itself gives off no light.',
    ]
  }
  const spectral = object.spectralClass
  const what =
    object.kind === 'white-dwarf'
      ? 'a white dwarf'
      : object.kind === 'brown-dwarf'
        ? 'a brown dwarf'
        : object.kind === 'binary'
          ? 'part of a multiple-star system'
          : spectral
            ? `${article(spectral)} ${spectral} star`
            : 'a high-proper-motion star'
  const motion =
    object.pmMasYr != null
      ? ` and a proper motion of ${Math.round(object.pmMasYr).toLocaleString('en-US')} mas/yr`
      : ''
  const magnitude = object.gMag != null ? ` at G = ${object.gMag.toFixed(3)}` : ''
  const first = `${object.name} is ${what}${place}, listed by Gaia DR4 as source ${object.sourceId}${magnitude}${motion}.`
  if (lightYears != null && object.parallaxMas != null) {
    return [
      first,
      `A catalog parallax of ${object.parallaxMas.toFixed(2)} mas places it about ${formatLy(lightYears)} light-years away.`,
    ]
  }
  return [first, 'The picture is the real Digitized Sky Survey field at the sky position of this Gaia DR4 source.']
}

function article(word: string): 'a' | 'an' {
  return /^[AEFHILMNORSX]/i.test(word) ? 'an' : 'a'
}

export function keyStat(object: Discovery): string {
  const lightYears = distanceLy(object.parallaxMas)
  if (lightYears != null) return `${formatLy(lightYears)} ly`
  if (object.massSun != null) return `${object.massSun}× the Sun`
  if (object.gMag != null) return `G ${object.gMag.toFixed(2)}`
  return KIND_LABEL[object.kind]
}

export function shareLine(day: number | null, object: Discovery): string {
  const head = day == null ? 'Gaia Daily' : `Gaia Daily #${day}`
  const magnitude = object.gMag != null ? ` · G ${object.gMag.toFixed(2)}` : ''
  return `${head} — ${object.name} · ${keyStat(object)}${magnitude} ✨`
}

export function xIntentUrl(text: string, pageUrl: string): string {
  const params = new URLSearchParams({ text, url: pageUrl })
  return `https://x.com/intent/tweet?${params.toString()}`
}
