const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

async function sendVerificationEmail(email, otp) {
    await transporter.sendMail({
        from: `"EduSphere Security" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "EduSphere - Email Verification",
        text: `Your EduSphere verification code is ${otp}. It expires in 5 minutes.`,
        html: `
            <div style="font-family:Arial;background:#f1f5f9;padding:30px">

                <div style="background:#081426;color:white;padding:25px;border-radius:12px">
                    <h1>EduSphere</h1>
                    <p>Your Complete Academic Ecosystem</p>
                </div>

                <div style="background:white;padding:30px">
                    <h2>Verify Your Email Address</h2>

                    <p>Use the verification code below to verify your EduSphere account.</p>

                    <div style="background:#eff6ff;color:#2563eb;padding:25px;text-align:center;font-size:36px;font-weight:bold;letter-spacing:10px;border-radius:10px">
                        ${otp}
                    </div>

                    <p>This verification code expires in 5 minutes.</p>

                    <p>Do not share this code with anyone.</p>

                    <p>If you did not request this code, ignore this email.</p>

                    <hr>

                    <p>EduSphere Security Team</p>
                    <p>Atria Institute of Technology</p>
                </div>

            </div>
        `
    });
}

module.exports = sendVerificationEmail;
