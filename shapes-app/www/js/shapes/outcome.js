/*
 * Copyright (c) 2018-2026 CriticalBlue Ltd.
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

// What the app shows after one request: the stage graphic and the result card.
// This file has no UI, so the tests in shapes-app/test run it in Node as it is.
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    } else {
        root.Shapes = root.Shapes || {};
        root.Shapes.outcome = factory();
    }
}(this, function () {
    "use strict";

    // Each request gives up after this many seconds
    var TIMEOUT_SECONDS = 15;
    var TIMEOUT_MS = TIMEOUT_SECONDS * 1000;

    // The colour of the status pill: 2xx, 4xx and 5xx, or no response
    var Tone = { OK: "ok", ERROR: "error", NETWORK: "network" };

    // The graphic on the stage
    var Graphic = {
        IDLE: "idle",
        HELLO: "hello",
        CIRCLE: "circle",
        SQUARE: "square",
        TRIANGLE: "triangle",
        RECTANGLE: "rectangle",
        REJECTED: "rejected",
        OFFLINE: "offline"
    };

    // Error codes of the Cordova Advanced HTTP plugin (www/error-codes.js)
    var SSL_EXCEPTION = -2;
    var ABORTED = -8;

    var HINT_NO_ERROR =
        "Check that the URL is https://shapes.approov.io and nothing between the app and the API blocks the request.";
    var HINT_SERVER =
        "Try again. If it keeps failing, send the request ID to Approov support.";
    var HINT_NO_RESPONSE =
        "Check that the device is online and the URL is https://shapes.approov.io. A proxy can also cause this.";
    var HINT_APPROOV_NETWORK = "Check that the device is online, then try again.";
    var HINT_PINNING =
        "A proxy such as Charles or mitmproxy is intercepting the traffic, or the API's certificate changed. " +
        "Turn the proxy off and try again.";
    var HINT_SETUP =
        "Check the Approov setup steps in this quickstart's README: the config string, and that the SDK starts " +
        "before the first request.";

    // The path of a URL without a trailing slash, for example "/v3/shapes"
    function pathOf(url) {
        var path = String(url)
            .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "")
            .split(/[?#]/)[0]
            .replace(/\/+$/, "");
        return path === "" ? "/" : path;
    }

    // A body that is not a JSON object counts as having no error object
    function parseObject(body) {
        if (typeof body !== "string" || body.trim() === "") {
            return null;
        }
        try {
            var json = JSON.parse(body);
            return json !== null && typeof json === "object" && !Array.isArray(json) ? json : null;
        } catch (e) {
            return null;
        }
    }

    // A non-empty string field of a JSON object, or null
    function text(object, name) {
        var value = object ? object[name] : null;
        return typeof value === "string" && value !== "" ? value : null;
    }

    function capitalise(value) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    }

    var SHAPES = {
        circle: Graphic.CIRCLE,
        square: Graphic.SQUARE,
        triangle: Graphic.TRIANGLE,
        rectangle: Graphic.RECTANGLE
    };

    function outcome(fields) {
        var result = {
            graphic: Graphic.IDLE,
            pill: "",
            tone: Tone.OK,
            title: "",
            code: null,
            body: null,
            hint: null,
            requestId: null,
            isShape: false,
            installSignature: null,
            logStatus: "-"
        };
        Object.keys(fields).forEach(function (key) {
            result[key] = fields[key];
        });
        return result;
    }

    // Turns a response from the Shapes API into an outcome. The body is read
    // whatever the status: shape, status and message_signature on success, and
    // the error object on a rejection. The request ID comes from
    // error.request_id, or else from the X-Request-ID response header.
    function fromResponse(hello, status, body, requestIdHeader) {
        var json = parseObject(body);
        var error = json && json.error !== null && typeof json.error === "object" ? json.error : null;
        var requestId = text(error, "request_id") ||
            (typeof requestIdHeader === "string" && requestIdHeader.trim() !== "" ? requestIdHeader.trim() : null);
        var pill = String(status);
        var common = { pill: pill, requestId: requestId, logStatus: pill };

        function make(fields) {
            var all = {};
            Object.keys(common).forEach(function (key) { all[key] = common[key]; });
            Object.keys(fields).forEach(function (key) { all[key] = fields[key]; });
            return outcome(all);
        }

        if (status >= 200 && status <= 299) {
            if (hello) {
                return make({
                    graphic: Graphic.HELLO,
                    tone: Tone.OK,
                    title: "Connected",
                    body: "The app reached shapes.approov.io."
                });
            }
            var shape = text(json, "shape");
            var signature = json ? json.message_signature : null;
            var installSignature = signature && typeof signature === "object" ? text(signature, "install") : null;
            var graphic = shape ? SHAPES[shape.toLowerCase()] : null;
            if (graphic) {
                return make({
                    graphic: graphic,
                    tone: Tone.OK,
                    title: shape,
                    body: text(json, "status"),
                    isShape: true,
                    installSignature: installSignature
                });
            }
            return make({
                graphic: Graphic.IDLE,
                tone: Tone.OK,
                title: shape || "Unknown shape",
                body: shape ? "Unknown shape" : null,
                isShape: true,
                installSignature: installSignature
            });
        }

        if (status >= 500) {
            return make({
                graphic: Graphic.REJECTED,
                tone: Tone.ERROR,
                title: "The server failed",
                code: text(error, "code"),
                hint: HINT_SERVER
            });
        }

        if (error) {
            var reason = text(error, "reason");
            return make({
                graphic: Graphic.REJECTED,
                tone: Tone.ERROR,
                title: reason ? capitalise(reason) : "Request rejected",
                code: text(error, "code"),
                hint: text(error, "hint")
            });
        }
        return make({
            graphic: Graphic.REJECTED,
            tone: Tone.ERROR,
            title: text(json, "status") || "Request rejected",
            hint: HINT_NO_ERROR
        });
    }

    // A request that got no response, with the platform's error message
    function noResponse(message) {
        return outcome({
            graphic: Graphic.OFFLINE,
            pill: "No response",
            tone: Tone.NETWORK,
            title: "Couldn't reach the server",
            body: message,
            hint: HINT_NO_RESPONSE,
            logStatus: "no-response"
        });
    }

    // A request that Approov stopped before it was sent
    function notSent(fields) {
        fields.pill = "Not sent";
        fields.logStatus = "not-sent";
        if (!fields.tone) {
            fields.tone = Tone.ERROR;
        }
        if (!fields.graphic) {
            fields.graphic = Graphic.REJECTED;
        }
        return outcome(fields);
    }

    // The ARC and rejection reasons from a rejection message. The plugin sends
    // "... REJECTED: <ARC> <reasons>" on Android and "... rejection <ARC> <reasons>"
    // on iOS. The reasons are only there when they are turned on for the account.
    function rejectionDetails(message) {
        var match = /(?:REJECTED:|rejection)\s+(\S+)\s*(.*)$/.exec(message);
        if (!match) {
            return { arc: null, reasons: null };
        }
        var reasons = match[2].trim();
        if (reasons === "" || reasons === "null" || reasons === "(null)") {
            reasons = null;
        }
        return { arc: match[1], reasons: reasons };
    }

    // Turns a failure from the Cordova Advanced HTTP plugin into an outcome.
    // status is the plugin's error code (below zero) and message its error text.
    // The Approov plugin starts its own messages with "Approov": those requests
    // were never sent.
    function fromFailure(status, message) {
        var said = typeof message === "string" && message !== "" ? message : "Error " + status;
        if (/^Approov\b/.test(said)) {
            if (/REJECTED|rejection/.test(said)) {
                var details = rejectionDetails(said);
                var hint = "ARC: " + (details.arc || "none") + ". ";
                if (details.reasons) {
                    hint += "Rejection reasons: " + details.reasons + ". ";
                }
                hint += "Send the ARC to Approov support to find out why.";
                return notSent({
                    title: "The device failed Approov's checks",
                    body: said,
                    hint: hint
                });
            }
            if (/NO_NETWORK|POOR_NETWORK|MITM_DETECTED|network error/i.test(said)) {
                return notSent({
                    graphic: Graphic.OFFLINE,
                    tone: Tone.NETWORK,
                    title: "Approov couldn't reach its service",
                    body: said,
                    hint: HINT_APPROOV_NETWORK
                });
            }
            return notSent({
                title: "Approov isn't set up correctly",
                body: said,
                hint: HINT_SETUP
            });
        }
        if (status === SSL_EXCEPTION) {
            return notSent({
                title: "The connection failed Approov's pinning check",
                body: said,
                hint: HINT_PINNING
            });
        }
        return noResponse(said);
    }

    // A request that got no response within TIMEOUT_SECONDS
    function fromTimeout() {
        return noResponse("The request timed out after " + TIMEOUT_SECONDS + " seconds.");
    }

    // Turns what the plugin passed to its success or failure callback into an
    // outcome. A status above zero is an HTTP response: the plugin puts its body
    // in data on success and in error on failure.
    function fromPluginResponse(hello, response) {
        var res = response || {};
        var status = typeof res.status === "number" ? res.status : -1;
        if (status > 0) {
            var body = typeof res.data === "string" ? res.data : res.error;
            return fromResponse(hello, status, body, header(res.headers, "x-request-id"));
        }
        return fromFailure(status, typeof res.error === "string" ? res.error : null);
    }

    // A response header by name, whatever its case
    function header(headers, name) {
        if (!headers || typeof headers !== "object") {
            return null;
        }
        var keys = Object.keys(headers);
        for (var i = 0; i < keys.length; i++) {
            if (keys[i].toLowerCase() === name) {
                return headers[keys[i]];
            }
        }
        return null;
    }

    // The log line developers paste into support tickets, for example
    // "Shapes GET /v3/shapes 400 token_missing 6e91b433-a320-444d-99fb-31a61410ed39"
    function logLine(path, result) {
        return "Shapes GET " + path + " " + result.logStatus + " " + (result.code || "-") + " " +
            (result.requestId || "-");
    }

    return {
        TIMEOUT_SECONDS: TIMEOUT_SECONDS,
        TIMEOUT_MS: TIMEOUT_MS,
        ABORTED: ABORTED,
        Tone: Tone,
        Graphic: Graphic,
        pathOf: pathOf,
        fromResponse: fromResponse,
        fromFailure: fromFailure,
        fromTimeout: fromTimeout,
        fromPluginResponse: fromPluginResponse,
        logLine: logLine
    };
}));
