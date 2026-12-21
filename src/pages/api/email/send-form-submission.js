import nodemailer from "nodemailer";
import { emailValidator } from "../../../utils/string-utils.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false });
  }

  const { fields, formName } = req.body || {};
  const requiredFields = [
    "firstName",
    "lastName",
    "email",
    "subject",
    "message",
  ];
  if (
    formName !== "Contact" ||
    !fields ||
    typeof fields !== "object" ||
    Array.isArray(fields) ||
    requiredFields.some(
      name => typeof fields[name] !== "string" || !fields[name].trim()
    ) ||
    !emailValidator(fields.email) ||
    (fields.paintings !== undefined && typeof fields.paintings !== "string")
  ) {
    return res.status(400).json({ success: false });
  }

  let transporter = nodemailer.createTransport({
    host: "smtp.mailgun.org",
    port: 587,
    auth: {
      user: process.env.MAILGUN_USER,
      pass: process.env.MAILGUN_SMTP_PASSWORD,
    },
  });

  const fieldData = Object.entries(fields)
    .map(
      ([key, value]) =>
        `<div style="margin: 10px 0;">
          <p style="color:#999999;text-transform:lowercase;font-size:14px;margin:0;">${key}</p>
          <p style="font-size:16px;margin:0;">${value}</p>
        </div>
        `
    )
    .join(""); // join removes the trailing commas

  await transporter.sendMail({
    from: "Nora Camps Contact Form Submission noreply@noracamps.com",
    to: ["nora@noracamps.com", "justindemarchi@gmail.com", "ncamps@duo.ca"],
    subject: `${formName} Submission`,
    html: `
    <div style="width:550px;margin:0 auto;display:block">
        <h2 style="font-family:Open Sans,Helvetica Neue,Helvetica,Arial,sans-serif;font-size:24px">New ${formName} Submission for Nora Camps</h2>
        ${fieldData}
        <p style="font-size:16px;"><a href="mailto:${fields.email}">Click here</a> to reply to ${fields.name}</p>
      </div>
    `,
  });

  res.status(200).json({ success: true });
}
