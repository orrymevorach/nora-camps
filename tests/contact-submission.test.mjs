import assert from "node:assert/strict";
import test from "node:test";
import nodemailer from "nodemailer";
import handler from "../src/pages/api/email/send-form-submission.js";

const validFields = {
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  subject: "Painting inquiry",
  message: "I would like to know more.",
  paintings: "Not Applicable",
};

async function submit(req) {
  let mail;
  const originalCreateTransport = nodemailer.createTransport;
  nodemailer.createTransport = () => ({
    sendMail: async message => {
      mail = message;
    },
  });
  const res = {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  try {
    await handler(req, res);
    return { res, mail };
  } finally {
    nodemailer.createTransport = originalCreateTransport;
  }
}

test("rejects requests other than POST", async () => {
  const { res, mail } = await submit({ method: "GET" });
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
  assert.equal(mail, undefined);
});

test("rejects empty or invalid contact submissions without sending email", async () => {
  const invalidBodies = [
    undefined,
    {},
    { formName: "Contact", fields: {} },
    { formName: "Contact", fields: [] },
    { formName: "Other", fields: validFields },
    ...["firstName", "lastName", "email", "subject", "message"].map(name => ({
      formName: "Contact",
      fields: { ...validFields, [name]: "  " },
    })),
    { formName: "Contact", fields: { ...validFields, email: "invalid" } },
    { formName: "Contact", fields: { ...validFields, message: null } },
    { formName: "Contact", fields: { ...validFields, paintings: [] } },
  ];

  for (const body of invalidBodies) {
    const { res, mail } = await submit({ method: "POST", body });
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { success: false });
    assert.equal(mail, undefined);
  }
});

test("sends a valid contact submission", async () => {
  const { res, mail } = await submit({
    method: "POST",
    body: { formName: "Contact", fields: validFields },
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { success: true });
  assert.equal(mail.subject, "Contact Submission");
  assert.match(mail.html, /I would like to know more\./);
});
