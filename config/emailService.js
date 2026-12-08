const nodemailer = require("nodemailer");

async function sendEmail(message) {
    const cloudDemo =
        process.env.CLOUD_DEMO === "true" ||
        process.env.RENDER === "true";

    if (!cloudDemo) {
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });

        return transporter.sendMail(message);
    }

    if (
        !process.env.BREVO_API_KEY ||
        !process.env.BREVO_SENDER_EMAIL
    ) {
        throw new Error("Brevo configuration missing");
    }

    const response = await fetch(
        "https://api.brevo.com/v3/smtp/email",
        {
            method: "POST",
            headers: {
                "api-key": process.env.BREVO_API_KEY,
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                sender: {
                    name: process.env.BREVO_SENDER_NAME ||
                        "EduSphere Security",
                    email: process.env.BREVO_SENDER_EMAIL
                },
                to: [{ email: message.to }],
                subject: message.subject,
                htmlContent: message.html
            }),
            signal: AbortSignal.timeout(15000)
        }
    );

    if (!response.ok) {
        console.error("Brevo email failed:", response.status);
        throw new Error("Email delivery request failed");
    }

    return response.json();
}

module.exports = sendEmail;
