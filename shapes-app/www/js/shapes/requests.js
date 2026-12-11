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

// The one request in flight, and the last result. They live here, apart from
// the screen, so the screen can draw itself again at any time and still show
// a request that is in flight or a result that came back meanwhile.
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory(require("./outcome"));
    } else {
        root.Shapes = root.Shapes || {};
        root.Shapes.requests = factory(root.Shapes.outcome);
    }
}(this, function (outcomes) {
    "use strict";

    var state = {
        // "hello" or "shape" while a request is in flight, else null
        busy: null,
        // the outcome of the last request, or null before the first one
        outcome: null,
        // message_signature.install from the last shape response
        installSignature: null
    };
    var listeners = [];
    // goes up on reset, so a request from before a reset changes nothing
    var generation = 0;
    var log = function (line) { console.log(line); };

    function update(changes) {
        var next = {};
        Object.keys(state).forEach(function (key) { next[key] = state[key]; });
        Object.keys(changes).forEach(function (key) { next[key] = changes[key]; });
        state = next;
        listeners.slice().forEach(function (listener) { listener(state); });
    }

    // Calls listener(state) after every change. Returns a function that stops it.
    function subscribe(listener) {
        listeners.push(listener);
        return function () {
            listeners = listeners.filter(function (other) { return other !== listener; });
        };
    }

    function getState() {
        return state;
    }

    // Sends one request with send(url, done), which calls done(response) with
    // what the plugin passed to its success or failure callback, and returns
    // the plugin's request ID. Gives up after TIMEOUT_MS: abort(id) stops the
    // request, and the result does not wait for it. Calls done(outcome) once.
    function runRequest(hello, url, send, abort, done) {
        var finished = false;
        var requestId = null;
        var timer = setTimeout(function () {
            if (finished) {
                return;
            }
            finished = true;
            if (requestId !== null && abort) {
                try {
                    abort(requestId);
                } catch (e) {
                    // the request may have ended already
                }
            }
            done(outcomes.fromTimeout());
        }, outcomes.TIMEOUT_MS);

        function finish(response) {
            if (finished) {
                return;
            }
            finished = true;
            clearTimeout(timer);
            done(outcomes.fromPluginResponse(hello, response));
        }

        try {
            requestId = send(url, finish);
        } catch (error) {
            finish({ status: -1, error: error && error.message ? error.message : String(error) });
        }
    }

    // Starts a request unless one is in flight. Taps while a request is in
    // flight are ignored, and a failed request is never retried. Returns false
    // when the tap was ignored.
    function startRequest(kind, url, send, abort) {
        if (state.busy) {
            return false;
        }
        update({ busy: kind });
        var started = generation;
        runRequest(kind === "hello", url, send, abort, function (outcome) {
            if (started !== generation) {
                return;
            }
            log(outcomes.logLine(outcomes.pathOf(url), outcome));
            var changes = { busy: null, outcome: outcome };
            // only a shape response changes what the meter shows for v5
            if (outcome.isShape) {
                changes.installSignature = outcome.installSignature;
            }
            update(changes);
        });
        return true;
    }

    // For the tests: back to the state at launch, and where log lines go
    function reset(logger) {
        generation += 1;
        listeners = [];
        log = logger || function (line) { console.log(line); };
        state = { busy: null, outcome: null, installSignature: null };
    }

    return {
        subscribe: subscribe,
        getState: getState,
        runRequest: runRequest,
        startRequest: startRequest,
        reset: reset
    };
}));
