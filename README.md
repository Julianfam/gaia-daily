# Gaia Daily — One New Star Every Day

A lightweight daily discovery from Tiny Worlds. Everyone gets the same real Gaia DR4 source for a UTC date, shown on a real Digitized Sky Survey photograph.

**Live:** https://gaia-daily.vercel.app

Part of Tiny Worlds by Magical Realism.

## Run locally

```bash
npm install
npm run dev
```

The dev server listens on port **47321**.

```bash
npm run build
npm run preview
```

## Data

G magnitudes and proper motions are taken from ESA’s published Gaia DR4 high-proper-motion table, which ESA extracted from `gaiadr4.gaia_source`. On 2 December 2026 the public TAP tableset at `https://gea.esac.esa.int/tap-server/tap` included `gaiadr4.gaia_source`, `gaiadr4.bh_two_body_orbit`, `gaiadr4.gaia_exoplanet_candidates`, and `gaiadr4.nearest_stars_dynamics`. ADQL jobs returned HTTP 429 because the anonymous queue was full, so the app bundles those published rows instead of inventing identifiers.

Sky pictures are DSS2 color cutouts from the CDS HiPS service. Each source id links to ESASky at that position.

The footer links to Tiny Worlds’ 3D Solar System: https://sistema-solar-two-livid.vercel.app
