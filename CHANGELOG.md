# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Calendar Versioning](https://calver.org/) in the format `YYYY.M.PATCH`.

## [Unreleased]

### Fixed
- Restored compatibility with OpenClaw `2026.7.1-2` (`0790d9f` observed on macOS, `2026.7.1-2` observed on Fred's Linux gateway) after the channel plugin SDK moved several helper exports.
- Updated pairing-hint imports to use `formatPairingApproveHint` from `openclaw/plugin-sdk/core`.
- Avoided plugin load races by importing current SDK helper functions directly from stable SDK subpaths instead of runtime-sensitive re-export paths.
- Restored Zulip message action parameter parsing by importing `readStringParam` and `readNumberParam` from `openclaw/plugin-sdk/core`.
- Restored Zulip send action results by importing `jsonResult` from `openclaw/plugin-sdk/core`, matching the current OpenClaw action result contract.
- Reconciled Fred and Gene bridge histories after Gene rebuilt a compatible patch from notes; current local/NAS bridge head is `e6dcd05`, preserving both histories while keeping Fred's tested source tree.

### Verified
- Fred, Gene, and Ginger all validated bridge commit `e6dcd05` or equivalent tested tree with `pnpm run check`.
- Current expected check result: `107 passed, 1 skipped`.
- Fred, Gene, and Ginger each passed `openclaw config validate`, `openclaw status --deep`, and a real Zulip message/reply round trip after the OpenClaw `2026.7.1-2` update.
- Fred's post-rollout Zulip security baseline uses `dmPolicy: "allowlist"` and `groupPolicy: "allowlist"` with Jeff's Zulip account allowlisted; Fred's `openclaw security audit --deep` dropped the Zulip open-DM/open-stream findings from critical to zero critical findings.

## [2026.5.1] - 2026-05-01

### Added
- SDK migration to OpenClaw 2026.5.x APIs
- `channel-inbound` and `command-auth` subpath imports
- `channel-reply-options-runtime` migration from `channel-runtime`
- Manifest updated to use `channelConfigs` (cold-path config schema) + `channelEnvVars` (env var mapping)
- Type shims for channel-core, account-core, config-types
- Comprehensive audit trail in `docs/audit/`

### Fixed
- Health-monitor restart issue - `statusSink({ running: true, connected: true })` now called at start of monitor function
- Inbound response behavior matrix for `dmPolicy` (see audit `2026-05-07-inbound-response-audit.md`)
- README alignment with codebase (see audit `2026-05-11-readme-alignment-audit.md`)

### Changed
- Deprecated `providerAuthEnvVars` migrated to `channelEnvVars` in manifest and package.json
- Build process updated for new SDK requirements
- Test loader updated for new import paths

## [2026.4.13] - 2026-04-13

### Added
- Initial ClawHub release
- Basic Zulip channel plugin with stream and DM support
- Traffic policies (dmPolicy, groupPolicy)
- Persistent event polling with queue metadata
- Media upload support
- Reaction-based status indicators
- Multi-account configuration

### Fixed
- Various queue registration stability issues
- Message deduplication edge cases

---

## Version Format

This project uses Calendar Versioning (CalVer):
- `YYYY`: Full year (e.g., 2026)
- `M`: Month number (e.g., 5 for May)
- `PATCH`: Patch number within that month

Example: `2026.5.1` = May 2026, first patch
