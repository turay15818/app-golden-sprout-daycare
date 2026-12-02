# Sending the iPhone app to TestFlight

Push to `main` and GitHub builds the app and sends it to TestFlight. Nothing runs on your Mac. Do steps 1-4 once.

## 1. Create the app in App Store Connect (once)
1. appstoreconnect.apple.com → Apps → **+** → New App.
2. Platform iOS, name **Golden Sprout Daycare**, language English, SKU `goldensprout-daycare`.
3. Bundle ID: `com.goldensprout.daycare`. If it is not in the list, first add it at developer.apple.com → Certificates, Identifiers & Profiles → Identifiers → **+** → App IDs → App.

## 2. Make an App Store Connect key (once)
App Store Connect → Users and Access → Integrations → App Store Connect API → **+**. Access must be **Admin** (this lets Apple create the signing certificate on its own servers, so no certificates are kept in the repo). Download the `.p8` file (only once). Note the **Key ID** and **Issuer ID** at the top of the page.

Your **Team ID** is at developer.apple.com → Membership details.

## 3. Put the code on GitHub (once)
```
cd MobileAppDayCare
git remote add origin git@github.com:<you>/<repo>.git
git add -A && git commit -m "iOS TestFlight pipeline"
git push -u origin main
```
(The first push will fail the build until step 4 is done. That is fine.)

## 4. Give GitHub the keys (once)
Repository → Settings → Secrets and variables → Actions.

Secrets:
| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | your Team ID |
| `ASC_KEY_ID` | the Key ID |
| `ASC_ISSUER_ID` | the Issuer ID |
| `ASC_KEY_BASE64` | the `.p8` file as base64: `base64 -i AuthKey_XXXX.p8 \| pbcopy` |

Variables tab: `PRODUCTION_HOST` = `https://goldensproutdaycare.com` (the API's public https address).

## 5. Testers
App Store Connect → your app → TestFlight. Add yourself and your team as **Internal Testers** (they must be users in App Store Connect): they get each build within minutes of it finishing processing, with no Apple review. **External** testers (anyone else) need an email invite or a public link, and Apple reviews the first build of each version (about a day).

## Every day after that
`git push` to `main`. The Actions tab shows progress (about 15-25 minutes). TestFlight then notifies testers. The build number is the GitHub run number, so it always goes up. To raise the version testers see (1.0, 1.1…), change `MARKETING_VERSION` in Xcode.

## Notes
- The API must be reachable over **https** from the internet; the phone app will not talk to plain http.
- Commit `package-lock.json` (`npm install` once, then commit it) so every build uses the same package versions.
- Test accounts: give testers a parent and a staff login from the real server.
