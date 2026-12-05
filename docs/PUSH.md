# Push alerts (phone notifications)

The app already shows alerts inside the app (bell on Today). Follow these steps once to make them arrive on the lock screen too.
Until then nothing breaks: the app simply skips push.

## 1. Firebase (carries both Apple and Android push)
1. console.firebase.google.com > Add project "Golden Sprout".
2. Add an iOS app with bundle ID `com.goldensprout.daycare`. Download `GoogleService-Info.plist` and drag it into Xcode under `MobileAppDayCare` (tick "Copy items" and the app target).
3. Project settings > Cloud Messaging > Apple app configuration > upload an APNs Auth Key (developer.apple.com > Keys > + > Apple Push Notifications service). You need the Key ID and your Team ID.
4. Project settings > Service accounts > Generate new private key. Keep the JSON safe.

## 2. The phone app
```
npm install @react-native-firebase/app @react-native-firebase/messaging
cd ios && bundle exec pod install && cd ..
```
In Xcode: target > Signing & Capabilities > + Capability > **Push Notifications** and **Background Modes > Remote notifications**.
In `ios/MobileAppDayCare/AppDelegate.swift` add `import Firebase` and `FirebaseApp.configure()` at the start of `didFinishLaunchingWithOptions`.
Commit `GoogleService-Info.plist` only if the repository is private.

## 3. The server
Set these two variables where the API runs, then restart it:
```
FCM_PROJECT_ID=<the Firebase project id>
FCM_SERVICE_ACCOUNT_BASE64=$(base64 -w0 service-account.json)
```
Run the new migration: `npm run migration:up` (adds the alerts and device tables).

## What parents receive
- "<Child> was collected": who collected them and when.
- "<Child>'s day": meals, nap, mood and a photo, sent with the pickup.
- "Message from <staff>": when the nursery replies in Chat.
Safety alerts stay on; the choices in More > Alerts are kept on the phone.
