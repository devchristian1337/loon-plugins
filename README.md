<p align="center">
  <img src="https://iili.io/3FBKKaj.png" width="700" />
</p>

<h1 align="center">Loon Plugins</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-iOS-blue" alt="Platform iOS" />
  <img src="https://img.shields.io/badge/Loon-v3.3.4+-orange" alt="Loon v3.3.4+" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License MIT" />
</p>

<p align="center">A collection of ad-blocking and premium-unlocking plugins for <a href="https://apps.apple.com/app/loon/id1373567447">Loon</a>, an advanced network tool for iOS.</p>

## 📋 Table of Contents

- [Available Plugins](#available-plugins)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [How These Plugins Work](#how-these-plugins-work)
- [Troubleshooting](#troubleshooting)
- [Updates](#updates)
- [Star History](#star-history)
- [Development](#development)
- [Disclaimer](#disclaimer)
- [License](#license)
- [Author](#author)

## 🔌 Available Plugins

| Plugin                                                                                                                                                                | Description                                   | Key Features                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| [Badoo AdBlock](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Badoo.lpx)   | Blocks the advertising SDKs used by Badoo     | Banner and interstitial removal, rewarded videos kept            |
| [Spotify](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Spotify.lpx)       | Removes ads and unlocks some premium features | No ads, cleaner Home/Search/Now Playing, AI DJ removed           |
| [YouTube](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/YouTube.lpx)       | Removes ads from the YouTube app              | Ad removal, background playback, subtitle translation, channel blocklist |
| [SoundCloud](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/SoundCloud.lpx) | Unlocks SoundCloud Go+ features               | Premium content and features, Upgrade tab and badge removed      |
| [Tinder AdBlock](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Tinder.lpx) | Hides Tinder ads and upsells                  | No ads in the card stack, no Gold/Platinum upsell modals         |
| [X AdBlock](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/X.lpx)                | Removes ads from the X (Twitter) web app      | No promoted posts or ad carousels in the Home timeline |

## ✨ Features

### Badoo AdBlock Plugin

- 🚫 Blocks the main mobile ad networks (AdMob, Meta Audience Network, AppLovin, Unity Ads, Vungle, InMobi, Mintegral, Pangle and others)
- 🎬 Keeps the rewarded videos served by Google (e.g. the one that unlocks a Crush): a script lets only those ad requests through
- 🔒 Requires MITM on the two Google ad hosts; without a trusted certificate the Google ads are not blocked
- ⚠️ Note: Loon applies the plugin to all traffic, so these ad networks are blocked in every app. The rewarded videos of Tinder go through Google too and keep working
- ✅ Facebook login keeps working

### Spotify Plugin

- 🚫 Remove playback, Home, Search and scroll advertisements
- 🧹 Optional switches to hide the discovery feed on the Now Playing screen, the membership info, the AI DJ entry and the podcast recommendations on Home ("Episodes to try" and similar)
- ⚙️ Local protobuf override by default (Premium configuration snapshot chosen by app version: 9.1.76+ or older, with the ad, upsell and capping flags fixed afterwards), also on the configuration and account attribute refreshes introduced by app 9.1.98
- ⚠️ Note: Audio quality cannot be set to "Very High"

### YouTube Plugin

- 🚫 Block ads in the feed, search results (including the pages loaded while scrolling), Shorts and player
- ⏯️ Optional background playback
- 🌍 Translate existing subtitle tracks to zh-CN or en-US
- 🙈 Hide the Shorts shelf from the Home feed or from every feed and search results
- 🧭 Hide the Shorts tab and the Create button from the bottom bar
- 🚷 Manual or remote channel blocklist, with optional hourly refresh of the remote list
- 🔍 Built-in logging tool for troubleshooting

### SoundCloud Plugin

- 🔓 Unlock SoundCloud Go+ premium features
- 🎵 Access to premium-only tracks and content
- 🧹 Optionally removes the Upgrade tab and the "listen without ads" badge
- 🚫 Blocks the ad servers the app contacts at launch (promoted content, Aditude and Prebid)

### Tinder AdBlock Plugin

- 🚫 No ads in the card stack, Explore and match list
- 🙈 Hides the Gold/Platinum upsell modals, tooltips and merchandising cards
- 🎬 The rewarded video that grants extra likes keeps working
- ⚠️ Premium features are not unlocked: likes, Rewind, Passport and Likes You are enforced by the server

### X AdBlock Plugin (web app)

Removes the ads from the Home timeline of the X (Twitter) web app: `x.com` opened in Safari or added to the Home Screen as a web app. It filters the `HomeTimeline` and `HomeLatestTimeline` GraphQL responses and drops the entries X marks as promoted.

- Removes promoted posts (entries whose id starts with `promoted`, or that carry `promotedMetadata`), including promoted items inside conversation modules.
- Removes the carousel modules X uses for multi-card ads (optional, on by default).
- Optional: hide the "Who to follow" suggestions and the message prompts.
- Cursors and paging instructions are never touched, so infinite scroll keeps working. Responses without ads are passed through untouched.
- MITM on `x.com` only.
- **The native X app is not supported**: it pins its certificates on `api.x.com` and `api.twitter.com` and refuses the Loon certificate, so its traffic can neither be inspected nor modified. Verified on real captures.

The script is tested against anonymized fixtures: run `npm test` from the repository root.

## 📝 Requirements

- iOS device with [Loon](https://apps.apple.com/app/loon/id1373567447) installed (version 3.3.4 or newer, 3.5.1 or newer for the YouTube and Spotify plugins)
- QUIC fallback protection enabled in Loon settings
- MITM enabled with a trusted certificate for Badoo, Spotify, YouTube, SoundCloud, Tinder and X
- Not supported on tvOS devices
- For Spotify: log in again after enabling the plugin

## 📲 Installation

1. Make sure you have [Loon](https://apps.apple.com/app/loon/id1373567447) installed (v3.3.4+)
2. Enable QUIC fallback protection in Loon settings
3. Click on the download link for the desired plugin:
   - [Badoo AdBlock Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Badoo.lpx)
   - [Spotify Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Spotify.lpx)
   - [YouTube Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/YouTube.lpx)
   - [SoundCloud Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/SoundCloud.lpx)
   - [Tinder AdBlock Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/Tinder.lpx)
   - [X AdBlock Plugin](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/devchristian1337/loon-plugins/refs/heads/main/Plugins/X.lpx)
4. Loon will prompt you to add the plugin - confirm by tapping "Add Plugin"
5. For YouTube, Spotify, SoundCloud and X, you can configure plugin settings in the Loon app
6. Restart the respective app
7. Wait a few moments for the plugin to take effect

## 🔧 How These Plugins Work

These plugins use various techniques to enhance your app experience:

- **Rule-based blocking**: Rejects connections to ad networks at the domain level
- **URL Rewriting**: Blocks ad requests and modifies network responses
- **Script Injection**: Modifies app behavior to enable premium features
- **MitM (Man-in-the-Middle)**: Intercepts and modifies traffic securely
- **Header Manipulation**: Bypasses restrictions by modifying request headers

## ❓ Troubleshooting

**Badoo AdBlock Plugin Issues:**

- If ads still appear, force-close and reopen Badoo, and check that MITM is active for pubads.g.doubleclick.net
- If a rewarded video does not start, try again later: the other networks stay blocked, so fewer videos are available
- Some sponsored content served from Badoo's own domains cannot be blocked without MITM

**Spotify Plugin Issues:**

- Log in again after enabling the plugin
- Restart the app and wait a few minutes for changes to take effect
- Some premium features may still be unavailable (e.g., very high audio quality)
- After a Spotify update, update the plugin in Loon too: the configuration snapshot follows the app version

**YouTube Plugin Issues:**

- Make sure MITM is enabled and the Loon certificate is trusted
- If ads still appear, try clearing the app cache or reinstalling YouTube
- Background playback requires enabling "Background App Refresh" for YouTube
- Use the built-in logging tool to collect diagnostics

**SoundCloud Plugin Issues:**

- Restart the app after installing the plugin
- Some region-restricted content may still be unavailable

**Tinder AdBlock Plugin Issues:**

- Force-close Tinder and reopen it so the configuration is fetched again
- Check that MITM is active for api.gotinder.com
- Like limits and Gold features stay as they are: they are enforced by Tinder's servers

**X AdBlock Plugin Issues:**

- Use X from Safari or from the web app added to the Home Screen: the native X app is not supported
- Check that MITM is active for x.com
- Reload the timeline after enabling the plugin
- Turn on the Debug log switch to see how many entries each response loses

## 🔄 Updates

Check back regularly for updates to existing plugins and new additions to the collection.

## ⭐ Star History

<a href="https://www.star-history.com/?repos=devchristian1337%2Floon-plugins&type=date&legend=top-left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=devchristian1337/loon-plugins&type=date&legend=top-left&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=devchristian1337/loon-plugins&type=date&legend=top-left" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=devchristian1337/loon-plugins&type=date&legend=top-left" />
  </picture>
</a>

## 🛠️ Development

The YouTube and Spotify scripts are built from readable sources:

- `src/YouTube/request.js` and `src/YouTube/response.js` are the sources of `Scripts/YouTube/*.min.js`.
- `src/Spotify/proto.js` and the configuration snapshots in `src/Spotify/config` are the sources of `Scripts/Spotify/spot-proto-ev3.js`.
- The scripts are generated with [terser](https://github.com/terser/terser): run `npm install` once, then `npm run build` from the repository root after every change to the sources.
- Never edit the generated files by hand: the header of each one carries the SHA-256 of the source it was built from.
- Run `npm test` from the repository root to test the X, Spotify, YouTube, SoundCloud, Tinder and Badoo scripts against their fixtures.

### Changelog

The [changelog page](https://loon-plugins.vercel.app/changelog) of the site is built from `changelog.json`. With every change that users can notice:

1. Update `#!date` in the `.lpx` file.
2. Add an entry at the top of `changelog.json`, with a new `id`, the `plugins`, the same `date`, the `type` (`new`, `improved` or `fixed`) and the `text` in the six languages. `commit` is optional: leave it out when the entry is part of the same commit as the change.
3. Run `npm test`: it fails when a plugin has a `#!date` newer than its latest entry, or when a language is missing.
4. Push to `main`. The `Deploy site` workflow runs the tests and then asks Vercel for a new build of the site.

The workflow needs a deploy hook, to be set up once: in the Vercel project of the site, open Settings > Git > Deploy Hooks and create one for the `main` branch, then save its URL in this repository as the `VERCEL_DEPLOY_HOOK` secret, under Settings > Secrets and variables > Actions. Anyone who has the URL can start a build, so never commit it.

## ⚠️ Disclaimer

These plugins are for personal use only. Use at your own risk. The developer is not responsible for any issues that may arise from using these plugins, including but not limited to account restrictions or app functionality.

The plugins are not affiliated with Badoo, Spotify, YouTube, SoundCloud, Tinder, X, or their parent companies in any way.

## 📄 License

[MIT License](LICENSE)

## 👨‍💻 Author

[devchristian1337](https://github.com/devchristian1337)

---

<p align="center">Made with ❤️ for the Loon community</p>
