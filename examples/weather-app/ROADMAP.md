---
project: Weather App
status: active
---

# Weather App · Roadmap

**Principle:** One city, one glance: today's weather and the next 7 days. Offline-first.

## Phase 0 · Preparation

- [x] 0.1 Requirements and roadmap (10.11.2026)
- [x] 0.2 Weather data provider chosen (12.11.2026)
  - Open-Meteo: free, no key needed
- [x] 0.3 Design: 5 screens and a flow (14.11.2026)

## Phase 1 · Today

**Goal:** Current weather for the chosen city.

- [x] 1.1 Location permission and city search (18.11.2026)
- [x] 1.2 Current conditions card (20.11.2026)
- [/] 1.3 Hourly chart for the next 24 hours
  - Temperature line done, rain bars left
- [ ] 1.4 Pull to refresh and offline cache

**Done when:** The app shows today's weather without network after the first load.

## Phase 2 · Week

- [ ] 2.1 7-day list
- [?] 2.2 Units setting
  - Decision: follow the system locale, or always ask on first launch?
- [ ] 2.3 Severe weather alerts

## Phase 3 · Release

- [ ] 3.1 App icon and store screenshots
- [ ] 3.2 TestFlight and Play closed test
