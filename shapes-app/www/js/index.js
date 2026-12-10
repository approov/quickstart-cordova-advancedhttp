/*
 * Copyright (c) 2018-2022 CriticalBlue Ltd.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
 * Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

var HELLO_URL = "https://shapes.approov.io/hello";

// COMMENT THE LINE BELOW IF USING APPROOV WITH API PROTECTION
var SHAPE_URL = "https://shapes.approov.io/v1/shapes";

// UNCOMMENT THE LINE BELOW IF USING APPROOV WITH API PROTECTION
//var SHAPE_URL = "https://shapes.approov.io/v3/shapes";

// COMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
var API_KEY = "yXClypapWNHIifHUWmBIyPFAm";

// UNCOMMENT THE LINE BELOW IF USING APPROOV WITH SECRETS PROTECTION
//var API_KEY = "shapes_api_key_placeholder";

// Tag for logging
var TAG = "CordovaApproovShapes";

// Sent on every request, so the Shapes API can count each quickstart
var QUICKSTART_ID = "quickstart-cordova-advancedhttp";

// The headers for both requests. Hello does not need the API key to pass, but
// the API uses it to count the first step of the quickstart.
function requestHeaders() {
    return {"Api-Key": API_KEY, "X-Approov-Quickstart": QUICKSTART_ID};
}

// Main initialization for the app
function initialize() {
    document.addEventListener('deviceready', onDeviceReady, false);
}

// Setup when the Cordova environment is fully loaded
function onDeviceReady() {
    // UNCOMMENT THE LINES BELOW TO ADD APPROOV
    /*cordova.plugin.http.approovInitialize("<enter-your-config-string-here>",
        () => {},
        (err) => {
            console.log(TAG + ": Approov initialization error: " + err.message);
        });*/

    // UNCOMMENT IF USING APPROOV WITH SECRETS PROTECTION
    //cordova.plugin.http.approovAddSubstitutionHeader("Api-Key", "");

    document.getElementById("helloButton").onclick = () => startRequest("hello", HELLO_URL);
    document.getElementById("shapeButton").onclick = () => startRequest("shape", SHAPE_URL);
    Shapes.requests.subscribe(showState);
    console.log(TAG + ": Ready");
}

// Sends one GET request with the Advanced HTTP plugin. done gets what the
// plugin passes to its success or failure callback. Returns the request ID.
function sendRequest(url, done) {
    return cordova.plugin.http.get(url, {}, requestHeaders(), done, done);
}

// Stops a request that timed out
function abortRequest(requestId) {
    cordova.plugin.http.abort(requestId, () => {}, () => {});
}

// Starts a request, unless one is in flight
function startRequest(kind, url) {
    Shapes.requests.startRequest(kind, url, sendRequest, abortRequest);
}

// Shows the request in flight or the last result
function showState(state) {
    if (state.busy) {
        var url = state.busy === "hello" ? HELLO_URL : SHAPE_URL;
        updateDisplay("Calling " + Shapes.outcome.pathOf(url) + "\u2026", "approov.png");
    } else if (state.outcome) {
        var graphic = state.outcome.graphic;
        var image = ["circle", "square", "triangle", "rectangle", "hello"].indexOf(graphic) >= 0 ?
            graphic + ".png" : "confused.png";
        updateDisplay(state.outcome.pill + ": " + state.outcome.title, image);
    }
}

// Update the displayed text and image
function updateDisplay(text, image) {
    if (text != null) {
        var display = document.getElementById("text");
        display.textContent = text;
    }
    if (image != null) {
        var display = document.getElementById("image");
        if (image == "") {
            display.src = ""
        } else {
            var newImage = new Image;
            newImage.onload = function () {
                display.src = this.src;
            }
            newImage.src = "img/" + image;
        }
    }
}
