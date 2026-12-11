// Tests for www/js/shapes/protection.js. Run with: node --test test
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { protectionOf, protectionLabel } = require("../www/js/shapes/protection");

test("v1 fills the API key segment", () => {
    const p = protectionOf("/v1/shapes", null);
    assert.deepEqual([p.apiKey, p.approov, p.signature], [true, false, false]);
    assert.equal(p.sentence, "API key only. Anyone who copies the key can call the API.");
    assert.equal(protectionLabel(p), "Protection: API key on, Approov off, Signature off");
});

test("v3 fills API key and Approov", () => {
    const p = protectionOf("/v3/shapes", "valid");
    assert.deepEqual([p.apiKey, p.approov, p.signature], [true, true, false]);
    assert.equal(p.sentence, "Only the genuine app on a safe device gets a shape.");
});

test("v5 shows a signature only after the API saw a valid one", () => {
    const before = protectionOf("/v5/shapes", null);
    assert.equal(before.signature, false);
    assert.equal(before.sentence, "The API also checks request signatures when message signing is on.");
    const valid = protectionOf("/v5/shapes", "valid");
    assert.equal(valid.signature, true);
    assert.equal(valid.sentence, "Each request is also signed by this app install.");
    assert.equal(protectionLabel(valid), "Protection: API key on, Approov on, Signature on");
    const off = protectionOf("/v5/shapes", "not_required");
    assert.equal(off.signature, false);
    assert.equal(off.sentence, "Message signing is off for this app, so its requests are not signed.");
});

test("any other path hides the track and sentence", () => {
    const p = protectionOf("/v2/shapes", null);
    assert.equal(p.sentence, null);
    assert.deepEqual([p.apiKey, p.approov, p.signature], [false, false, false]);
});
