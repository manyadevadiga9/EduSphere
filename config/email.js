const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

async function sendResetEmail(email, resetLink) {
    await transporter.sendMail({
        from: `"EduSphere Security" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "EduSphere - Password Reset Request",
        text: `Reset your EduSphere password using this link: ${resetLink}`,
        html: `
            <div style="font-family:Arial;padding:30px;background:#f1f5f9">
                <div style="background:#081426;color:white;padding:25px;border-radius:12px">
                    <h1>EduSphere</h1>
                    <p>Your Complete Academic Ecosystem</p>
                </div>

                <div style="background:white;padding:25px">
                    <h2>Reset Your Password</h2>
                    <p>We received a request to reset your EduSphere password.</p>

                    <a href="${resetLink}"
                       style="display:inline-block;background:#2563eb;color:white;padding:14px 25px;text-decoration:none;border-radius:8px">
                       Reset Password
                    </a>

                    <p>This link expires in 15 minutes.</p>
                    <p>If you did not request this, ignore this email.</p>

                    <hr>
                    <p>EduSphere Security Team</p>
                    <p>Atria Institute of Technology - Academic Portal</p>
                </div>
            </div>
        `
    });
}

module.exports = sendResetEmail;
