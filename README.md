# Approov Tutorial: Cordova Advanced HTTP

**This tutorial is for Cordova apps on Android and iOS that make their API calls with the [Advanced HTTP plugin](https://www.npmjs.com/package/cordova-plugin-advanced-http).** It adds Approov to a sample app with the Approov Advanced HTTP plugin, which is in this repo. Using another framework or networking library? See the [other quickstarts](https://approov.io/resource/quickstarts/).

The sample app, Shapes, asks an API for a random shape. Right now, anyone who copies the app's API key gets a shape too. **After this tutorial, only your app does.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/how-it-works-dark.svg">
  <img alt="Now the Shapes app and anyone with a copied API key both get a shape. After this tutorial the app proves to the Approov cloud that it is genuine, gets a token and sends it with each request, so a copied key is rejected." src="readme-images/how-it-works-light.svg">
</picture>

## How the Advanced HTTP plugin works

You don't change your networking code. The Approov plugin replaces `cordova-plugin-advanced-http` and keeps its interface, so your `cordova.plugin.http` calls stay as they are. Once you start Approov, the plugin adds what Approov needs to each request. In this tutorial that is a plugin swap in step 2 and the initialize lines in step 5.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/package-dark.svg">
  <img alt="Your code calls cordova.plugin.http, as before. The Approov Advanced HTTP plugin keeps the interface of the standard plugin. Once you start Approov, its Approov service layer adds the Approov token, fills in secure strings, and checks the connection goes to the real API. The service layer uses the Approov SDK, which talks to the Approov cloud." src="readme-images/package-light.svg">
</picture>

The plugin source is in [`plugins/approov-advanced-http`](plugins/approov-advanced-http). It uses Approov SDK 3.7.0. Every Approov method it adds is in [REFERENCE.md](REFERENCE.md).

## What you will do

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/journey-dark.svg">
  <img alt="What the API checks as you go: API key only at step 1, an Approov token from step 7, and at step 8 the API key is delivered at runtime as a secure string." src="readme-images/journey-light.svg">
</picture>

Eight steps, about 20 minutes. Each line of code you change is marked with a `STEP` comment and its number.

## Before you start

* An Approov account. Your **config string** is in your onboarding email.
* The [Approov CLI](https://docs.approov.io/getting-started/cli-installation/), signed in. Step 8 needs an admin role.
* [Node.js](https://nodejs.org/) and the [Cordova CLI](https://cordova.apache.org/docs/en/latest/guide/cli/) 13.0.0 or later.
* For Android: [Android Studio](https://developer.android.com/studio) with Android SDK Platform 34 and Build Tools 34.0.0, `ANDROID_HOME` set, JDK 17 or 21, and [Gradle](https://gradle.org/install/) on your `PATH`. An emulator or phone with Android 7.0 (API 24) or later.
* For iOS: Xcode, [CocoaPods](https://cocoapods.org/), and a simulator or iPhone with iOS 15 or later.
* This repo:

    ```sh
    git clone https://github.com/approov/quickstart-cordova-advancedhttp.git
    ```

## Run it

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-1-dark.svg">
  <img alt="Step 1 of 8, run it. Changes: run the app." src="readme-images/step-1-light.svg">
</picture>

### Run the app

In a terminal, add the Android platform and the standard Advanced HTTP plugin, then build and run the app:

```sh
cd quickstart-cordova-advancedhttp/shapes-app
cordova platform add android@13.0.0
cordova plugin add cordova-plugin-advanced-http
cordova run android
```

**iOS:** the standard plugin does not build with Xcode 27. Add the Approov plugin instead of the standard one. Until you start Approov in step 5, it sends requests just like the standard plugin. If you build for both platforms, use the Approov plugin for both.

```sh
cd quickstart-cordova-advancedhttp/shapes-app
cordova platform add ios@8.2.0
cordova plugin add ../plugins/approov-advanced-http
cordova run ios --emulator --buildFlag="IPHONEOS_DEPLOYMENT_TARGET=15.0"
```

Tap **Get shape**.

<img src="readme-images/shapes-good.png" width="240" alt="The Shapes app on iOS showing a triangle, with only the API key segment of the protection meter filled">

The meter at the top shows what the API checks. Right now it checks only an API key, and the key is inside the app. **Anyone who copies the key gets a shape too.**

<details>
<summary>What else is on the screen</summary>

* **Say hello** checks that the app can reach `https://shapes.approov.io/hello`.
* When a request fails, the card under the shape says why and what to check.
* Each result is also logged, for example `Shapes GET /v3/shapes 400 token_missing <request ID>`. On Android, see it with `adb logcat | grep "Shapes GET"`. On iOS, search for `Shapes GET` in the Console app. Include that line if you contact Approov support.
* Each request sends `X-Approov-Quickstart: quickstart-cordova-advancedhttp`, so the Shapes API can count how many people reach each step.
</details>

<details>
<summary>Running on an iPhone</summary>

In `shapes-app/config.xml`, change `id` in `<widget id="io.approov.demo.shapes.http.cordova">` to a bundle identifier of your own. Change it there, not in Xcode: each `cordova run ios` writes the bundle identifier from `config.xml` into the Xcode project again.

Open `platforms/ios/App.xcworkspace` in Xcode and pick your team in **Signing & Capabilities**. Then run `cordova run ios --device --buildFlag="IPHONEOS_DEPLOYMENT_TARGET=15.0"`.

On an iPhone X or older, Cordova installs the app with ios-deploy. Install it first with `npm install -g ios-deploy`. Newer iPhones don't need it.

Xcode 27 builds only for iOS 15 and later. The build flag raises the app and the Approov SDK pod, which ask for earlier versions.
</details>

## Set up Approov

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-setup-dark.svg">
  <img alt="You change package.json and index.js, and run approov api -add and approov appsigncert -add in the terminal, so the Approov cloud knows your API and your app." src="readme-images/part-setup-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-2-dark.svg">
  <img alt="Step 2 of 8, set up Approov. Changes: terminal." src="readme-images/step-2-light.svg">
</picture>

### Swap in the Approov plugin

If you added the Approov plugin in step 1, go on to step 3.

Otherwise, in the `shapes-app` folder, remove the standard plugin and add the Approov plugin from this repo:

```sh
cordova plugin remove cordova-plugin-advanced-http
cordova plugin add ../plugins/approov-advanced-http
```

<details>
<summary>Why there is no code change</summary>

The Approov plugin has the same interface as `cordova-plugin-advanced-http`, so every `cordova.plugin.http` call stays as it is. The two plugins can't be in one app at the same time. The Approov plugin adds Approov to a request only after you start Approov, and only for the domains you add in step 3.

The plugin on npm, `@approov/cordova-plugin-advanced-http` 3.2.2, uses an older Approov SDK and does not build for iOS with Xcode 27. The plugin in this repo has the same name and version, so `cordova plugin ls` shows `@approov/cordova-plugin-advanced-http 3.2.2` for it too, but it has Approov SDK 3.7.0.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-3-dark.svg">
  <img alt="Step 3 of 8, set up Approov. Changes: terminal." src="readme-images/step-3-light.svg">
</picture>

### Tell Approov about the API

```sh
approov api -add shapes.approov.io
```

<details>
<summary>Why</summary>

The plugin adds an Approov token only to requests to domains you add here. Approov signs tokens for `shapes.approov.io` with a key the Shapes API knows, so the API can check them.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-4-dark.svg">
  <img alt="Step 4 of 8, set up Approov. Changes: terminal." src="readme-images/step-4-light.svg">
</picture>

### Register your debug build

**Android:**

```sh
approov appsigncert -add ~/.android/debug.keystore -storePassword android -autoReg -dev
```

On Windows the keystore is `%USERPROFILE%\.android\debug.keystore`. **The change takes up to 30 seconds to arrive**, so carry on with step 5.

**iOS simulator:** apps on the simulator are not signed, so there is no certificate to register. In step 6 you tell Approov to pass your simulator instead.

<details>
<summary>Why, and what if it fails</summary>

Approov gives a valid token only to an app signed with a certificate you registered. Cordova signs Android debug builds with this keystore. `-dev` marks it as a [development certificate](https://docs.approov.io/operations/app-signing-certificates/development-and-testing/), so the app also passes on an emulator and under the debugger. Never use `-dev` for your release certificate.

If this keystore is already registered without `-dev`, the command fails. Find its fingerprint with `approov appsigncert -list`, remove it with `approov appsigncert -remove <fingerprint>`, and add it again.

On an iPhone, register your Apple development certificate instead. See [add app signing certificates](https://docs.approov.io/getting-started/add-app-signing-certificates/).
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-5-dark.svg">
  <img alt="Step 5 of 8, set up Approov. Changes: index.js." src="readme-images/step-5-light.svg">
</picture>

### Start Approov when the app starts

In `www/js/index.js`, uncomment the `STEP 5` lines in `onDeviceReady`. Replace `<enter-your-config-string-here>` with your config string:

```js
    cordova.plugin.http.approovInitialize("<enter-your-config-string-here>",
        () => {},
        (err) => {
            console.log(TAG + ": Approov initialization error: " + err.message);
        });
```

The config string tells the Approov SDK which account your app belongs to, and holds that account's public key. It looks like `#123456#K/XPlLtfcwnWkzv99Wj5VmAxo4CrU267J1KlQyoz8Qo=`. It is not a secret. If you can't find it, run `approov sdk -getConfigString`.

<details>
<summary>Why in onDeviceReady</summary>

Cordova calls `onDeviceReady` once its plugins are loaded, before you can tap a button. A request sent before Approov is initialized goes out without an Approov token. Settings such as secure string headers go straight after `approovInitialize`, as you will see in step 8.
</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-6-dark.svg">
  <img alt="Step 6 of 8, set up Approov. Changes: run the app, terminal." src="readme-images/step-6-light.svg">
</picture>

### Run the app with Approov

```sh
cordova run android                                                       # Android
cordova run ios --emulator --buildFlag="IPHONEOS_DEPLOYMENT_TARGET=15.0"  # iOS
```

Tap **Get shape**. You still get a shape, because the app still calls `v1`, which checks only the API key. But the request now goes through Approov, which adds a token.

The first request after you install the app can take a while, because Approov fetches its first token. If the card says the request timed out, tap **Get shape** again.

**iOS simulator:** tell Approov to pass the device that fetched a token most recently, which is your simulator. Then wait 30 seconds before step 7.

```sh
approov forcepass -addDevice latest
```

<details>
<summary>What the plugin does with each request</summary>

For each request to a domain you added in step 3, it:

* fetches an Approov token and sends it in the `Approov-Token` header
* checks that the connection goes to the real API, using Approov's [Managed Trust Roots](https://docs.approov.io/security-configuration/dynamic-pinning/#managed-trust-roots), so a proxy can't read or change the request

If Approov stops a request, the card says **Not sent** and why. **Say hello** goes to the same domain, so it gets a token too. `/hello` does not check it.
</details>

## Prove it's your app

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-token-dark.svg">
  <img alt="The app proves to the Approov cloud that it is genuine and gets a token. Its request carries the API key and the Approov token, and the Shapes API checks both." src="readme-images/part-token-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-7-dark.svg">
  <img alt="Step 7 of 8, prove it's your app. Changes: index.js, run the app." src="readme-images/step-7-light.svg">
</picture>

### Check the Approov token

In `www/js/index.js`, change `v1` to `v3` in `SHAPE_URL`:

```js
var SHAPE_URL = "https://shapes.approov.io/v3/shapes";
```

Run the app again and tap **Get shape**. You should see:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/meter-v3-dark.svg">
  <img alt="Protection meter with API key and Approov on, Signature off" src="readme-images/meter-v3-light.svg">
</picture>

**A copied key is no longer enough.** The v3 endpoint also needs a valid Approov token, and only your app, on a device that passed Approov's checks, gets one. No shape? See [If you don't get a shape](#if-you-dont-get-a-shape).

<details>
<summary>Why there is no signing step</summary>

Other Approov quickstarts go on to sign each request and call `v5`, which also checks the signature. The Approov Advanced HTTP plugin can't sign requests with the app install's key yet, so this tutorial stops at `v3`. If your account puts install public keys in tokens (`approov policy -setInstallPubKey on`), `v5` rejects this app's requests with `signature_missing`.
</details>

## Runtime Secrets

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/part-secret-dark.svg">
  <img alt="Your code sends a placeholder. The Approov package swaps in the real key, which the Approov cloud delivers at runtime as a secure string only to a genuine app, and the Shapes API gets the real key." src="readme-images/part-secret-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="readme-images/step-8-dark.svg">
  <img alt="Step 8 of 8, Runtime Secrets. Changes: index.js, terminal, run the app." src="readme-images/step-8-light.svg">
</picture>

### Deliver the API key at runtime

Use this when you can't change the API, for example when a third party runs it. With Approov Runtime Secrets, the key no longer ships in your app. Approov stores it as a **secure string** and delivers it at runtime, only to your genuine app.

1. In `www/js/index.js`, change `v3` back to `v1` in `SHAPE_URL`, and replace the API key with a placeholder:

    ```js
    var API_KEY = "shapes_api_key_placeholder";
    ```

2. Store the real key in Approov as a secure string:

    ```sh
    approov secstrings -addKey shapes_api_key_placeholder -predefinedValue yXClypapWNHIifHUWmBIyPFAm
    ```

3. In `www/js/index.js`, uncomment the `STEP 8` line in `onDeviceReady`:

    ```js
        cordova.plugin.http.approovAddSubstitutionHeader("Api-Key", "");
    ```

Run the app again and tap **Get shape**. You get a shape, **but the key is no longer in the app.** The app sends the placeholder, and the plugin swaps in the secure string just before the request leaves, only on a device that passed Approov's checks.

<details>
<summary>More about secure strings</summary>

The `STEP 8` line tells the plugin that the `Api-Key` header holds the name of a [secure string](https://docs.approov.io/backend-integration/secure-strings/). You can use both approaches in one app: tokens for the APIs you run, secure strings for the ones you don't. [SECRETS-PROTECTION.md](SECRETS-PROTECTION.md) has the other ways to use them.
</details>

## If you don't get a shape

The card under the shape says what went wrong. Tap the copy button to copy the request ID for support.

<img src="readme-images/shapes-token-missing.png" width="240" alt="The Shapes app showing a token_missing rejection with a hint">

| The card shows | Check |
|---|---|
| `token_missing` | Step 2 is done, step 5 is done with your config string, and `approov api -list` shows `shapes.approov.io` (step 3). |
| `token_signature_invalid` | The device failed Approov's checks. Check step 4 (Android) or the `forcepass` command in step 6 (iOS simulator), and wait 30 seconds after it. |
| `api_key_invalid` | In step 8, check the `secstrings` command and the `STEP 8` line. |
| Not sent, with an ARC | Approov stopped the request. Send the ARC to support, or [decode it](https://docs.approov.io/app-integration/frontend/attestation/#decoding-an-attestation-response-code). |
| Not sent, pinning check | A proxy such as Charles or mitmproxy is intercepting traffic. Turn it off. |
| No response, timed out after 15 seconds | The first token fetch after an install can be slow, mostly on an emulator. Tap **Get shape** again. |

<details>
<summary>Still stuck</summary>

* See why a device failed: the plugin logs each token it fetches, with its `arc` value. On Android, run `adb logcat -s ApproovService` and look for `token for shapes.approov.io`. On iOS, search for `ApproovService` in the Console app. More in [loggable tokens](https://docs.approov.io/core-concepts/approov-tokens/architecture-and-security/#loggable-tokens).
* See your account's results with `approov metrics`. They show up within a minute.
* If your device fails your security policy, for example because it is rooted, force the device that fetched a token most recently to pass:

    ```sh
    approov forcepass -addDevice latest
    ```
</details>

## Next: your own app

The Shapes API did the server side for you. For your own app:

1. Add Approov as in steps 2 and 5. In your app's folder, swap in the Approov plugin from your copy of this repo:

   ```sh
   cordova plugin remove cordova-plugin-advanced-http
   cordova plugin add <path-to-this-repo>/plugins/approov-advanced-http
   ```

   Use this repo's plugin, not the one on npm: `@approov/cordova-plugin-advanced-http` 3.2.2 has an older Approov SDK. This repo's plugin also shows version 3.2.2 in `cordova plugin ls`, but it has Approov SDK 3.7.0. Then initialize Approov in `onDeviceReady`. [REFERENCE.md](REFERENCE.md) lists every Approov method, and [API-PROTECTION.md](API-PROTECTION.md) has more options, such as the token header and prefetching.
2. [Check Approov tokens on your backend](https://docs.approov.io/getting-started/integrate-backend/). Until your backend checks them, your API is not protected.
3. [Register your release signing certificate](https://docs.approov.io/getting-started/add-app-signing-certificates/).
4. [Go live](https://docs.approov.io/getting-started/go-live/): monitor first, then reject requests without a valid token.
