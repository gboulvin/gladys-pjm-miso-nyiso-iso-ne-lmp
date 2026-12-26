# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- Real-time LMP (price, energy, congestion and loss components) of a PJM, MISO, NYISO or ISO-NE node, with history.
- Scene triggers `price_above_threshold` and `negative_price`, scene action `refresh_price`, dashboard widget `lmp_status`.
- Connection test action, descriptions and texts in English, French, German and Spanish, cover image.

### Changed

- Integration SDK checked: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.
- The integration is cloud only and limited to the US and Canada (`countries`).

### Removed

- The template demo devices, the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-pjm-miso-nyiso-iso-ne-lmp/releases/tag/v1.1.0
