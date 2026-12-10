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

// The Shapes screen: header, protection meter, stage, result card and action
// bar. index.js gives it the URLs and the functions that send and stop a
// request, so the Approov steps of the tutorial stay in index.js.
(function (root) {
    "use strict";

    var Shapes = root.Shapes;
    var Graphic = Shapes.outcome.Graphic;
    var Tone = Shapes.outcome.Tone;
    var pathOf = Shapes.outcome.pathOf;
    var requests = Shapes.requests;

    var COPY = {
        idleCaption: "Tap Get shape to call the API",
        loadingCaption: function (path) { return "Calling " + path + "…"; },
        meterLabel: "Protection",
        hintLabel: "What to check",
        copyLabel: "Copy request ID",
        copied: "Request ID copied"
    };

    var SVG = "http://www.w3.org/2000/svg";
    var OUTLINE = '<rect class="sa-outline" x="12" y="12" width="136" height="136" rx="24"/>';
    var TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5 L5 9 L9.5 3.5"/></svg>';
    var COPY_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/>' +
        '<path d="M10.5 3.5 V3 A1.5 1.5 0 0 0 9 1.5 H3 A1.5 1.5 0 0 0 1.5 3 V9 A1.5 1.5 0 0 0 3 10.5 H3.5"/></svg>';

    // The stage graphics, drawn from the SVGs in the spec on a 160 grid
    var GRAPHICS = {};
    GRAPHICS[Graphic.IDLE] = OUTLINE;
    GRAPHICS[Graphic.HELLO] = '<circle class="sa-mark-ok" cx="80" cy="80" r="66" stroke-width="8"/>' +
        '<path class="sa-mark-ok" d="M52 82 L72 102 L110 62" stroke-width="10" stroke-linecap="round" ' +
        'stroke-linejoin="round"/>';
    GRAPHICS[Graphic.CIRCLE] = '<circle class="sa-fill-circle" cx="80" cy="80" r="72"/>';
    GRAPHICS[Graphic.SQUARE] = '<rect class="sa-fill-square" x="12" y="12" width="136" height="136" rx="24"/>';
    GRAPHICS[Graphic.TRIANGLE] = '<path class="sa-fill-triangle" d="M80 18 L148 136 L12 136 Z" stroke-width="16" ' +
        'stroke-linejoin="round"/>';
    GRAPHICS[Graphic.RECTANGLE] = '<rect class="sa-fill-rectangle" x="4" y="38" width="152" height="84" rx="18"/>';
    GRAPHICS[Graphic.REJECTED] = OUTLINE + '<path class="sa-mark-error" d="M58 58 L102 102 M102 58 L58 102" ' +
        'stroke-width="10" stroke-linecap="round"/>';
    GRAPHICS[Graphic.OFFLINE] = OUTLINE + '<path class="sa-mark-network" d="M80 50 L80 92" stroke-width="10" ' +
        'stroke-linecap="round"/><circle class="sa-mark-network" cx="80" cy="112" r="6" stroke="none"/>';

    var SHAPE_GRAPHICS = [Graphic.CIRCLE, Graphic.SQUARE, Graphic.TRIANGLE, Graphic.RECTANGLE];

    // Android 13 and later show their own confirmation when an app copies
    // text, so there the toast is only announced to screen readers
    var androidVersion = /Android (\d+)/.exec(navigator.userAgent);
    var systemShowsCopy = androidVersion !== null && parseInt(androidVersion[1], 10) >= 13;

    var options = null;
    var els = {};
    var drawn = { graphic: null, outcome: null };
    var toastTimer = null;

    function byId(id) {
        return document.getElementById(id);
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined && text !== null) {
            node.textContent = text;
        }
        return node;
    }

    // Light and dark follow the system setting
    function followTheme() {
        var query = root.matchMedia ? root.matchMedia("(prefers-color-scheme: dark)") : null;
        function apply() {
            document.documentElement.setAttribute("data-theme", query && query.matches ? "dark" : "light");
        }
        apply();
        if (query && query.addEventListener) {
            query.addEventListener("change", apply);
        } else if (query && query.addListener) {
            query.addListener(apply);
        }
    }

    // The stage graphic's accessible label
    function graphicLabel(graphic, outcome) {
        if (SHAPE_GRAPHICS.indexOf(graphic) >= 0) {
            return outcome.title;
        }
        switch (graphic) {
            case Graphic.HELLO: return "Connected";
            case Graphic.REJECTED: return "Request rejected";
            case Graphic.OFFLINE: return "No response";
            default: return outcome && outcome.isShape ? outcome.title : "No shape yet";
        }
    }

    function drawMeter(state) {
        var path = pathOf(options.shapesUrl);
        var level = Shapes.protection.protectionOf(path, state.installSignature);
        els.meterPath.textContent = "GET " + path;
        els.meter.setAttribute("aria-label", level.sentence ?
            Shapes.protection.protectionLabel(level) + ". " + level.sentence :
            COPY.meterLabel + ": GET " + path);
        els.track.hidden = !level.sentence;
        els.note.hidden = !level.sentence;
        if (!level.sentence) {
            return;
        }
        var segments = [["API key", level.apiKey], ["Approov", level.approov], ["Signature", level.signature]];
        els.track.innerHTML = "";
        segments.forEach(function (segment) {
            var node = el("span", "sa-seg " + (segment[1] ? "sa-seg-on" : "sa-seg-off"));
            if (segment[1]) {
                node.innerHTML = TICK;
            }
            node.appendChild(document.createTextNode(segment[0]));
            els.track.appendChild(node);
        });
        els.note.textContent = level.sentence;
    }

    function drawStage(state) {
        var outcome = state.busy ? null : state.outcome;
        var graphic = outcome ? outcome.graphic : Graphic.IDLE;
        var caption = null;
        if (state.busy) {
            caption = COPY.loadingCaption(pathOf(state.busy === "hello" ? options.helloUrl : options.shapesUrl));
        } else if (!outcome) {
            caption = COPY.idleCaption;
        }
        els.caption.hidden = caption === null;
        els.caption.textContent = caption || "";
        els.stage.classList.toggle("sa-stage-captioned", caption !== null);

        var key = graphic + "|" + (outcome ? outcome.title : "");
        if (drawn.graphic === key) {
            return;
        }
        drawn.graphic = key;
        var svg = document.createElementNS(SVG, "svg");
        svg.setAttribute("viewBox", "0 0 160 160");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", graphicLabel(graphic, outcome));
        svg.innerHTML = GRAPHICS[graphic];
        if (SHAPE_GRAPHICS.indexOf(graphic) >= 0) {
            svg.setAttribute("class", "sa-enter");
        }
        els.stage.replaceChild(svg, els.graphic);
        els.graphic = svg;
    }

    function drawCard(state) {
        var outcome = state.outcome;
        if (!outcome) {
            els.card.hidden = true;
            return;
        }
        // the card stays as it is while the next request loads
        if (drawn.outcome === outcome) {
            return;
        }
        drawn.outcome = outcome;
        var card = els.card;
        card.innerHTML = "";

        var meta = el("div", "sa-card-meta");
        var tone = outcome.tone === Tone.OK ? "ok" : outcome.tone === Tone.ERROR ? "error" : "network";
        meta.appendChild(el("span", "sa-pill sa-pill-" + tone, outcome.pill));
        if (outcome.code) {
            meta.appendChild(el("span", "sa-code", outcome.code));
        }
        card.appendChild(meta);
        card.appendChild(el("p", "sa-card-title", outcome.title));
        if (outcome.body) {
            card.appendChild(el("p", "sa-card-body", outcome.body));
        }
        if (outcome.hint) {
            var hint = el("div", "sa-hint");
            hint.appendChild(el("p", "sa-hint-label", COPY.hintLabel));
            hint.appendChild(el("p", "sa-hint-text", outcome.hint));
            card.appendChild(hint);
        }
        if (outcome.requestId) {
            var foot = el("div", "sa-card-foot");
            foot.appendChild(el("span", "sa-code", "Request " + outcome.requestId.slice(0, 8)));
            var copy = el("button", "sa-copy");
            copy.type = "button";
            copy.setAttribute("aria-label", COPY.copyLabel);
            copy.innerHTML = COPY_ICON;
            copy.onclick = function () { copyRequestId(outcome.requestId); };
            foot.appendChild(copy);
            card.appendChild(foot);
        }
        card.hidden = false;
        card.scrollTop = 0;
        card.classList.remove("sa-card-in");
        void card.offsetWidth;
        card.classList.add("sa-card-in");
    }

    function drawButtons(state) {
        [[els.hello, "hello"], [els.shape, "shape"]].forEach(function (pair) {
            var button = pair[0];
            var spinner = button.querySelector(".sa-spinner");
            var busy = state.busy === pair[1];
            if (busy && !spinner) {
                spinner = el("span", "sa-spinner");
                spinner.setAttribute("aria-hidden", "true");
                button.insertBefore(spinner, button.firstChild);
            } else if (!busy && spinner) {
                button.removeChild(spinner);
            }
            if (busy) {
                button.setAttribute("aria-busy", "true");
            } else {
                button.removeAttribute("aria-busy");
            }
        });
    }

    function draw(state) {
        drawMeter(state);
        drawStage(state);
        drawCard(state);
        drawButtons(state);
    }

    function showToast(text) {
        els.toast.textContent = text;
        if (systemShowsCopy) {
            return;
        }
        els.toast.classList.add("sa-toast-on");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            els.toast.classList.remove("sa-toast-on");
        }, 2000);
    }

    // Copies the full request ID. The web view's clipboard API needs a secure
    // origin, so there is a fallback for older web views.
    function copyRequestId(id) {
        function fallback() {
            var area = document.createElement("textarea");
            area.value = id;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            try {
                document.execCommand("copy");
            } catch (e) {
                // nothing more to try
            }
            document.body.removeChild(area);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(id).catch(fallback);
        } else {
            fallback();
        }
        console.log("Shapes request ID " + id);
        showToast(COPY.copied);
    }

    // Draws the screen and wires the buttons. options: helloUrl, shapesUrl,
    // send(url, done) and abort(requestId), as in requests.startRequest.
    function start(opts) {
        options = opts;
        els = {
            meter: byId("protection"),
            meterPath: byId("protection-path"),
            track: byId("protection-track"),
            note: byId("protection-note"),
            stage: byId("stage"),
            graphic: byId("stage-graphic"),
            caption: byId("stage-caption"),
            card: byId("card"),
            hello: byId("helloButton"),
            shape: byId("shapeButton"),
            toast: byId("toast")
        };
        drawn = { graphic: null, outcome: null };
        els.hello.onclick = function () {
            requests.startRequest("hello", options.helloUrl, options.send, options.abort);
        };
        els.shape.onclick = function () {
            requests.startRequest("shape", options.shapesUrl, options.send, options.abort);
        };
        requests.subscribe(draw);
        draw(requests.getState());
        els.meter.hidden = false;
    }

    followTheme();
    Shapes.screen = { start: start };
}(this));
