# NoodleBot 1.1 — live monitoring
Requires Node.js 22 or newer, a Discord bot TOKEN environment variable and persistent writable storage. Install with npm install and run npm start. Run npm test before deployment. Do not start two instances using the same Discord token and data directory.

Direct Java status checks every approximately 10 seconds use the server address from config.js. Discord activity changes only when needed; existing count/status channels remain, refreshed at most every five minutes. Day commands and other existing commands are preserved. No new channels, server mod, panel credentials or RCON required.

The live test showed anonymous names and disabled or unreachable extended Query. /online reports count and only publicly disclosed names, /player retrieves a public Java profile but cannot infer offline status or playtime. /uptime is observed reachability, not server process uptime. Failed checks are not treated as zero players. The external API is a labelled cached fallback, never used for historical direct measurements.

Data defaults to ./data; set NOODLEBOT_DATA_DIR to a persistent host directory or volume. History is retained for 30 days, all-time peak separately. Schedule and overrides persist in JSON files. Back up this directory. No native database dependencies. A schedule interrupted during delivery is marked uncertain rather than automatically resent; verify manually. /schedule edit changes the time; cancel and recreate to change content. /changelog requires NOODLEBOX_CHANGELOG_URL (optional HTTPS URL).

Admin commands use the existing configured owner allowlist. Message previews have mentions disabled; explicit allow_mentions allows user mentions only. /editmessage replaces content and embeds of a bot-authored non-interactive message. Existing /sendchannel remains available.

Before deploying: verify runtime and persistent storage; install dependencies; run tests; run a test bot with separate credentials in a test guild if available; confirm public status, profile activity, button interactions, permissions, schedule delivery/cancellation/restart persistence, and existing channels. Do not deploy a second production-token instance.
