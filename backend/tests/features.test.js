import test from "node:test";
import assert from "node:assert/strict";

import { parseNumericMeasure, validateAssignmentCompliance } from "../utils/assignmentValidation.js";
import { renderInvoiceTemplate } from "../template/invoiceTemplate.js";
import Driver from "../model/Driver.js";
import OrganizationSubscription from "../model/OrganizationSubscription.js";
import app from "../app.js";

test("parseNumericMeasure parses numeric strings and numbers", () => {
    assert.equal(parseNumericMeasure("25 Tons"), 25);
    assert.equal(parseNumericMeasure("1500.5 kg"), 1500.5);
    assert.equal(parseNumericMeasure(10), 10);
    assert.equal(parseNumericMeasure(""), 0);
    assert.equal(parseNumericMeasure(null), 0);
});

test("validateAssignmentCompliance blocks over-capacity vehicle allocation", () => {
    const future = new Date(Date.now() + 86400000 * 30);
    const err = validateAssignmentCompliance(
        { weight: 30 },
        { capacity: "20 Tons", insurance_expiry: future, fitness_expiry: future, permit_expiry: future },
        { license_expiry: future }
    );
    assert.ok(typeof err === "string" && err.length > 0);
    assert.match(err, /capacity/i);
});

test("validateAssignmentCompliance blocks expired driver license", () => {
    const past = new Date(Date.now() - 86400000 * 5);
    const future = new Date(Date.now() + 86400000 * 30);
    const err = validateAssignmentCompliance(
        { weight: 10 },
        { capacity: "20 Tons", insurance_expiry: future, fitness_expiry: future, permit_expiry: future },
        { license_expiry: past }
    );
    assert.ok(typeof err === "string" && err.length > 0);
    assert.match(err, /license/i);
});

test("validateAssignmentCompliance blocks expired vehicle compliance permits", () => {
    const past = new Date(Date.now() - 86400000 * 5);
    const future = new Date(Date.now() + 86400000 * 30);
    const err = validateAssignmentCompliance(
        { weight: 10 },
        { capacity: "20 Tons", insurance_expiry: past, fitness_expiry: future, permit_expiry: future },
        { license_expiry: future }
    );
    assert.ok(typeof err === "string" && err.length > 0);
    assert.match(err, /insurance|fitness|permit|expired/i);
});

test("validateAssignmentCompliance passes when weight, license, and permits are valid", () => {
    const future = new Date(Date.now() + 86400000 * 30);
    const err = validateAssignmentCompliance(
        { weight: 10 },
        { capacity: "20 Tons", insurance_expiry: future, fitness_expiry: future, permit_expiry: future },
        { license_expiry: future }
    );
    assert.equal(err, null);
});

test("renderInvoiceTemplate renders TAX INVOICE with organization and customer details", () => {
    const html = renderInvoiceTemplate({
        invoice_number: "TMS-1001",
        total_amount: 11800,
        tax_amount: 1800,
        subtotal: 10000,
        status: "ISSUED",
        organization_id: {
            name: "Apex Logistics",
            gst_number: "27AABCU9603R1ZM",
            bank_name: "HDFC Bank",
            bank_account_number: "1234567890",
            bank_ifsc: "HDFC0001234",
        },
        customer_id: {
            name: "Acme Corp",
        },
    });
    assert.match(html, /TAX INVOICE/);
    assert.match(html, /TMS-1001/);
    assert.match(html, /Acme Corp/);
});

test("Driver schema includes license_expiry, address, and joining_date", () => {
    assert.ok(Driver.schema.path("license_expiry"));
    assert.ok(Driver.schema.path("address"));
    assert.ok(Driver.schema.path("joining_date"));
});

test("OrganizationSubscription schema supports all UI plans and statuses", () => {
    const planEnum = OrganizationSubscription.schema.path("plan").enumValues;
    const statusEnum = OrganizationSubscription.schema.path("status").enumValues;
    for (const p of ["STARTER", "PRO", "ENTERPRISE", "TRIAL", "GROWTH", "CUSTOM"]) {
        assert.ok(planEnum.includes(p), `Missing plan ${p}`);
    }
    for (const s of ["ACTIVE", "EXPIRED", "SUSPENDED", "PAST_DUE", "CANCELLED"]) {
        assert.ok(statusEnum.includes(s), `Missing status ${s}`);
    }
});

test("Express app loads cleanly with mounted routes", () => {
    assert.ok(app);
    assert.equal(typeof app.use, "function");
});
