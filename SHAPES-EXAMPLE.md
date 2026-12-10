# Shapes Example

This quickstart is written specifically for Android and iOS apps that are implemented using [`Cordova`](https://cordova.apache.org) and the [`Cordova Advanced HTTP networking plugin`](https://www.npmjs.com/package/cordova-plugin-advanced-http). This quickstart provides a detailed step-by-step example of integrating Approov into an app using a simple `Shapes` example that shows a geometric shape based on a request to an API backend that can be protected with Approov.

## WHAT YOU WILL NEED
* Access to a trial or paid Approov account
* The `approov` command line tool [installed](https://approov.io/docs/latest/approov-installation/) with access to your account
* The [Cordova CLI](https://cordova.apache.org/docs/en/latest/guide/cli/) (13.0.0 is used in this guide) and [Node.js](https://nodejs.org)
* [Android Studio](https://developer.android.com/studio) installed (version 2026.2 is used in this guide) if you will build the Android app, with the Android SDK Platform 34 and [Android SDK Build Tools](https://developer.android.com/tools) 34.0.0. The `ANDROID_HOME` value must be set to the Android SDK folder. Use JDK 17 or later (JDK 21 is used in this guide).
* [Gradle Build Tool](https://gradle.org/install/) on your `PATH` if you are using Android. Cordova uses it once to create the Gradle wrapper (8.13 was used in this guide)
* [Xcode](https://developer.apple.com/xcode/) installed (version 27.2 is used in this guide) to build iOS version of application
* [iOS Deploy](https://www.npmjs.com/package/ios-deploy) must be installed if intend to run on iOS devices
* [Cocoapods](https://cocoapods.org) installed to support iOS building (1.16.2 used in this guide)
* An iOS device or simulator if you  are using the iOS platform
* An Android device or emulator if you are using the Android platform
* The content of this repo

## RUNNING THE SHAPES APP WITHOUT APPROOV

The app is initially setup to run the standard [`Cordova Advanced HTTP networking plugin`](https://www.npmjs.com/package/cordova-plugin-advanced-http).

Firstly, we need to add the platforms and the standard plugin. Open a shell terminal at the `shapes-app` directory and type the following:

```
cordova platform add android@13.0.0
```
```
cordova platform add ios@8.2.0
```
```
cordova plugin add cordova-plugin-advanced-http
```

> **NOTE:** With Xcode 27, version 3.3.1 of the standard plugin does not compile for iOS (`do not include netinet6/in6.h directly`). If you build for iOS, add the Approov plugin from this repo instead, as shown in [Add the Approov plugin dependency](#add-the-approov-plugin-dependency). It sends requests exactly like the standard plugin until you initialize Approov.

Now we need to build and run the Cordova Shapes App. Type the following command for Android:

```
cordova run android
```

This builds the app for Android and runs it on a connected device.

Running an iOS app on a device requires code signing. Open the Xcode project located in `shapes-app/platforms/ios/App.xcworkspace`:

```
open platforms/ios/App.xcworkspace
```

Select your code signing team in the `Signing & Capabilities` section of the project. Also ensure you modify the app's `Bundle Identifier` so it contains a unique string (you can simply append your company name). This is to avoid Apple rejecting a duplicate `Bundle Identifier` when code signing is performed. Then return to the shell and enter:

```
cordova run ios
```

> **NOTE:** Xcode 27 only builds for iOS 15 and later, but the app (iOS 13) and the Approov SDK pod (iOS 12) ask for earlier versions. With Xcode 27, add a build flag: `cordova run ios --buildFlag="IPHONEOS_DEPLOYMENT_TARGET=15.0"`.

You should now be able to use the app to say hello and get shapes. You will see this:

<p>
    <img src="readme-images/shapes-app-idle.png" width="256" title="Shapes App">
</p>

The `Protection` meter at the top shows which checks the shapes request faces. The app reads it from the path of `SHAPE_URL` in `shapes-app/www/js/index.js`, so it changes as you follow this guide. Right now the request only carries an API key.

Tap the `Say hello` button and you should see this:

<p>
    <img src="readme-images/shapes-app-hello.png" width="256" title="Shapes App Good">
</p>

This checks the connectivity by connecting to the endpoint `https://shapes.approov.io/hello`. Now tap the `Get shape` button and you will see this (or a different shape):

<p>
    <img src="readme-images/shapes-app-v1.png" width="256" title="Shape">
</p>

This contacts `https://shapes.approov.io/v1/shapes` to get the name of a random shape. This endpoint is protected with an API key that is built into the code, and therefore can be easily extracted from the app.

The card under the shape shows the status code, the shape and the API's own text. When the API rejects a request, the card shows its reason and what to check. Each request also sends the header `X-Approov-Quickstart: quickstart-cordova-advancedhttp`, so Approov can see which quickstart is in use, and writes one line to the log, for example:

```
Shapes GET /v1/shapes 200 - 0f0fcf57-d0cd-4841-854e-a07f2cdab7d5
```

The last part is the request ID. If you contact Approov support about a failed request, send this line. On Android it is in `logcat`; on iOS it is in the Xcode console.

The screen itself is in `shapes-app/www/js/shapes`. You do not need to change it to follow this guide: all the Approov changes are in `shapes-app/www/js/index.js`.

The subsequent steps of this guide show you how to provide better protection, either using an Approov Token or by migrating the API key to become an Approov managed secret.

## ADD THE APPROOV PLUGIN DEPENDENCY

If you already added the Approov plugin from this repo at the start, for iOS, skip this section.

In a shell terminal at the `shapes-app` directory, type the following commands:

```
cordova plugin remove cordova-plugin-advanced-http
```
```
cordova plugin add ../plugins/approov-advanced-http
```

This removes the standard plugin and installs the Approov capable plugin from the `plugins/approov-advanced-http` folder of this repo. It uses Approov SDK 3.7.0 on Android and iOS. The plugin on [npm](https://www.npmjs.com/package/@approov/cordova-plugin-advanced-http), version 3.2.2, still uses an older SDK and does not build for iOS with Xcode 27.

## ENSURE THE SHAPES API IS ADDED

In order for Approov tokens to be generated or secrets managed for the shapes endpoint, it is necessary to inform Approov about it. Execute the following command:

```
approov api -add shapes.approov.io
```

Note that any Approov tokens for this domain will be automatically signed with the specific secret for this domain, rather than the normal one for your account.

## MODIFY THE APP TO USE APPROOV

Uncomment the three lines of Approov initialization code in `shapes-app/www/js/index.js`:

```Javascript
cordova.plugin.http.approovInitialize("<enter-your-config-string-here>",
```

The Approov SDK needs a configuration string to identify the account associated with the app. It will have been provided in the Approov onboarding email (it will be something like `#123456#K/XPlLtfcwnWkzv99Wj5VmAxo4CrU267J1KlQyoz8Qo=`). Copy this and use it to replace the text `<enter-your-config-string-here>`.

You should also change the Shapes endpoint the app is using by uncommenting the line:

```Javascript
var SHAPE_URL = "https://shapes.approov.io/v3/shapes";
```

Remember to comment out the previous definition of `SHAPE_URL`. The `Protection` meter now shows the API key and Approov checks.

## ADD YOUR SIGNING CERTIFICATE TO APPROOV

You should add the signing certificate used to sign apps so that Approov can recognize your app as being official.

### Android
Add the local certificate used to sign apps in Android Studio. The following assumes it is in PKCS12 format:

```
approov appsigncert -add ~/.android/debug.keystore -storePassword android -autoReg
```

See [Android App Signing Certificates](https://approov.io/docs/latest/approov-usage-documentation/#android-app-signing-certificates) if your keystore format is not recognized or if you have any issues adding the certificate. This also provides information about adding certificates for when releasing to the Play Store. Note also that you need to apply specific [Android Obfuscation](https://approov.io/docs/latest/approov-usage-documentation/#android-obfuscation) rules when creating an app release.

### iOS
These are available in your Apple development account portal. Go to the initial screen showing program resources:

![Apple Program Resources](readme-images/program-resources.png)

Click on `Certificates` and you will be presented with the full list of development and distribution certificates for the account. Click on the certificate being used to sign applications from your particular Xcode installation and you will be presented with the following dialog:

![Download Certificate](readme-images/download-cert.png)

Now click on the `Download` button and a file with a `.cer` extension is downloaded, e.g. `development.cer`. Add it to Approov with:

```
approov appsigncert -add development.cer -autoReg
```

If it is not possible to download the correct certificate from the portal then it is also possible to [add app signing certificates from the app](https://approov.io/docs/latest/approov-usage-documentation/#adding-apple-app-signing-certificates-from-app).

> **IMPORTANT:** Apps built to run on the iOS simulator are not code signed and thus auto-registration does not work for them. In this case you can consider [forcing a device ID to pass](https://approov.io/docs/latest/approov-usage-documentation/#forcing-a-device-id-to-pass) to get a valid attestation.

## SHAPES APP WITH APPROOV API PROTECTION

Run the app again as follows, for Android:

```
cordova run android
```

For iOS:

```
cordova run ios
```

Tap the `Get shape` button. You should now see this (or another shape):

<p>
    <img src="readme-images/shapes-app-approoved.png" width="256" title="Shape with Approov">
</p>

This means that the app is obtaining a validly signed Approov token to present to the shapes endpoint.

> **NOTE:** Running the app on an Android emulator or iOS simulator will not provide valid Approov tokens. You will need to ensure it always passes on your the device (see below).

## WHAT IF I DON'T GET SHAPES

If the API rejects the request, the card says why. For example, a request that reaches `/v3/shapes` without an Approov token looks like this:

<p>
    <img src="readme-images/shapes-app-v3-rejected.png" width="256" title="Request rejected">
</p>

If the card says `Not sent`, the Approov plugin stopped the request before it left the device, and the card says why: the device failed Approov's checks (with an ARC to send to Approov support), Approov could not reach its service, or the connection failed the pinning check. Each request gives up after 15 seconds and shows `No response`.

If you don't get a valid shape then there are some things you can try. Remember this may be because the device you are using has some characteristics that cause rejection for the currently set [Security Policy](https://approov.io/docs/latest/approov-usage-documentation/#security-policies) on your account:

* Ensure that the version of the app you are running is signed with the correct certificate.
* On Android, look at the [`logcat`](https://developer.android.com/studio/command-line/logcat) output from the device. You can see the specific Approov output using `adb logcat | grep ApproovService`. This will show lines including the loggable form of any tokens obtained by the app. You can easily [check](https://approov.io/docs/latest/approov-usage-documentation/#loggable-tokens) the validity and find out any reason for a failure.
* On iOS, look at the console output from the device using the [Console](https://support.apple.com/en-gb/guide/console/welcome/mac) app from MacOS. This provides console output for a connected simulator or physical device. Select the device and search for `ApproovService` to obtain specific logging related to Approov. This will show lines including the loggable form of any tokens obtained by the app. You can easily [check](https://approov.io/docs/latest/approov-usage-documentation/#loggable-tokens) the validity and find out any reason for a failure.
* Use `approov metrics` to see [Live Metrics](https://approov.io/docs/latest/approov-usage-documentation/#metrics-graphs) of the cause of failure.
* You can use a debugger or emulator/simulator and get valid Approov tokens on a specific device by ensuring you are [forcing a device ID to pass](https://approov.io/docs/latest/approov-usage-documentation/#forcing-a-device-id-to-pass). As a shortcut, you can use the `latest` as discussed so that the `device ID` doesn't need to be extracted from the logs or an Approov token.
* Also, you can use a debugger or Android emulator and get valid Approov tokens on any device if you [mark the signing certificate as being for development](https://approov.io/docs/latest/approov-usage-documentation/#development-app-signing-certificates).

## SHAPES APP WITH SECRETS PROTECTION

This section provides an illustration of an alternative option for Approov protection if you are not able to modify the backend to add an Approov Token check.

Firstly, revert any previous change to `shapes-app/www/js/index.js` for `SHAPE_URL` so that it uses `https://shapes.approov.io/v1/shapes`, which simply checks for an API key.

The `API_KEY` should also be changed to `shapes_api_key_placeholder`, removing the actual API key out of the code.

We need to inform Approov that it needs to substitute the placeholder value for the real API key on the `Api-Key` header. Find this line and uncomment it:

```Javascript
cordova.plugin.http.approovAddSubstitutionHeader("Api-Key", "");
```

You must inform Approov that it should map `shapes_api_key_placeholder` to `yXClypapWNHIifHUWmBIyPFAm` (the actual API key) in requests as follows:

```
approov secstrings -addKey shapes_api_key_placeholder -predefinedValue yXClypapWNHIifHUWmBIyPFAm
```

> Note that this command requires an [admin role](https://approov.io/docs/latest/approov-usage-documentation/#account-access-roles).

Build and run the app again and tap the `Get shape` button. You should now see a shape, with `(api key protected)` in the card, as in the first step. The `Protection` meter shows the API key check, because the API only checks the key on `/v1/shapes`.

This means that the app is able to access the API key, even though it is no longer embedded in the app configuration, and provide it to the shapes request.
