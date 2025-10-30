import nodemailer from "nodemailer";
import { EventEmitter } from "events";
import type { IEmailArgument } from "../../Common/Interface/user.interface.ts";


export const sendEmail = async ({
  to,
  cc,
  subject,
  content,
  attachments=[],
}: IEmailArgument) => {
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: +(process.env.SMTP_PORT || 465),
        secure: true, // 465 SSL
        auth: {
          user: process.env.USER_EMAIL,
          pass: process.env.USER_PASSWORD,
        },
      });   

      const info = await transporter.sendMail({
    from:`No reply <${process.env.USER_EMAIL}>`,
    to,
    cc,
    subject,
    text: typeof content === "string" ? content : JSON.stringify(content),
    attachments,
  });
  return info;
};


export const localEmitter = new EventEmitter();

localEmitter.on("sendEmail", async (args) => {
    console.log("[sendEmail] sending email to: ", args.to);
    await sendEmail(args);
});
