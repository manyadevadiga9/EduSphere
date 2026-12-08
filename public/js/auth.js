const managementTab = document.getElementById("managementTab");
const studentTab = document.getElementById("studentTab");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const portalRole = document.getElementById("portalRole");

const loginHeading = document.getElementById("loginHeading");
const loginSubtitle = document.getElementById("loginSubtitle");
const managementNote = document.getElementById("managementNote");
const togglePassword = document.getElementById("togglePassword");

const managementFields = document.getElementById("managementRegisterFields");
const registerHeading = document.getElementById("registerHeading");
const registerSubtitle = document.getElementById("registerSubtitle");
const registerSubmit = document.getElementById("registerSubmit");
const registerEmail = document.getElementById("registerEmail");
const registerOTP = document.getElementById("registerOTP");
const sendOTP = document.getElementById("sendOTP");
const otpMessage = document.getElementById("otpMessage");

let selectedRole = "management";
let cooldownTimer = null;
let otpSending = false;
let busy = false;
let verifiedRequestEmail = "";

function resetOTP() {
    clearInterval(cooldownTimer);
    cooldownTimer = null;
    verifiedRequestEmail = "";
    registerOTP.value = "";
    otpMessage.textContent = "";
    otpMessage.classList.remove("success");
    sendOTP.disabled = false;
    sendOTP.textContent = "Send OTP";
}

function selectPortal(role) {
    if (busy || otpSending) return;

    selectedRole = role;
    portalRole.value = role;

    managementTab.classList.toggle("active", role === "management");
    studentTab.classList.toggle("active", role === "student");

    managementTab.setAttribute("aria-pressed", role === "management");
    studentTab.setAttribute("aria-pressed", role === "student");

    loginForm.hidden = false;
    registerForm.hidden = true;

    registerTab.hidden = false;

    registerTab.textContent = role === "management"
        ? "New Management member? Register here"
        : "New student? Register here";

    managementNote.hidden = role !== "management";

    loginHeading.textContent = role === "management"
        ? "Management Login"
        : "Student Login";

    loginSubtitle.textContent = role === "management"
        ? "Sign in to your management workspace."
        : "Access your personal academic workspace.";

    document.getElementById("loginMessage").textContent = "";
    document.getElementById("registerMessage").textContent = "";

    registerForm.reset();
    resetOTP();
}

managementTab.addEventListener("click", () => {
    selectPortal("management");
});

studentTab.addEventListener("click", () => {
    selectPortal("student");
});

registerTab.addEventListener("click", () => {
    if (busy) return;

    loginForm.hidden = true;
    registerForm.hidden = false;

    const isManagement = selectedRole === "management";

    managementFields.hidden = !isManagement;

    registerOTP.required = isManagement;

    registerHeading.textContent = isManagement
        ? "Management Registration"
        : "Student Registration";

    registerSubtitle.textContent = isManagement
        ? "Create your official Management account."
        : "Create your student account.";

    registerEmail.placeholder = isManagement
        ? "name@atria.edu"
        : "Enter your personal email";

    registerSubmit.textContent = isManagement
        ? "Create Management Account"
        : "Create Student Account";
});

loginTab.addEventListener("click", () => {
    selectPortal(selectedRole);
});

togglePassword.addEventListener("click", () => {
    const password = document.getElementById("loginPassword");

    password.type = password.type === "password"
        ? "text" : "password";

    togglePassword.textContent =
        password.type === "password" ? "Show" : "Hide";
});

function officialEmail(email) {
    return /^[^\s@]+@atria\.edu$/i.test(email);
}

async function apiRequest(endpoint, payload) {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 30000);

    try {
        const response = await fetch("/api/auth/" + endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Request failed");
        }

        return data;

    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error(
                "Request timed out. Check your connection before retrying."
            );
        }

        throw error;

    } finally {
        clearTimeout(timeout);
    }
}

function startCooldown(seconds) {
    clearInterval(cooldownTimer);

    sendOTP.disabled = true;
    sendOTP.textContent = "Resend in " + seconds + "s";

    cooldownTimer = setInterval(() => {
        seconds--;

        if (seconds <= 0) {
            clearInterval(cooldownTimer);
            cooldownTimer = null;
            sendOTP.disabled = false;
            sendOTP.textContent = "Resend OTP";
        } else {
            sendOTP.textContent = "Resend in " + seconds + "s";
        }
    }, 1000);
}

registerEmail.addEventListener("input", resetOTP);

sendOTP.addEventListener("click", async () => {
    if (otpSending || busy) return;

    const email = registerEmail.value.trim().toLowerCase();

    otpMessage.classList.remove("success");

    if (!officialEmail(email)) {
        otpMessage.textContent =
            "Use your official @atria.edu email.";
        return;
    }

    otpSending = true;
    sendOTP.disabled = true;
    registerEmail.disabled = true;
    managementTab.disabled = true;
    studentTab.disabled = true;
    registerSubmit.disabled = true;

    sendOTP.textContent = "Sending...";
    otpMessage.textContent = "Sending verification code...";

    try {
        const data = await apiRequest("send-otp", { email });

        verifiedRequestEmail = email;

        otpMessage.textContent = data.message;
        otpMessage.classList.add("success");

        startCooldown(data.resendAfter || 60);

    } catch (error) {
        otpMessage.textContent = error.message;
        sendOTP.disabled = false;
        sendOTP.textContent = "Send OTP";

    } finally {
        otpSending = false;
        registerEmail.disabled = false;
        managementTab.disabled = false;
        studentTab.disabled = false;
        registerSubmit.disabled = false;
    }
});

async function authenticate(form, endpoint, payload, messageId) {
    if (busy || otpSending) return;

    const message = document.getElementById(messageId);
    const button = form.querySelector('[type="submit"]');
    const originalText = button.textContent;
    const requestedRole = selectedRole;

    busy = true;
    button.disabled = true;
    managementTab.disabled = true;
    studentTab.disabled = true;
    button.textContent = "Please wait...";

    message.textContent = "";
    message.classList.remove("success");

    try {
        const data = await apiRequest(endpoint, payload);

        if (endpoint === "register-management") {
            selectRegistrationSuccess(payload.email, data.message);
            return;
        }

        if (data.user.role !== requestedRole) {
            throw new Error("Please select the correct portal.");
        }

        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("refreshToken", data.refreshToken);
        sessionStorage.setItem("user", JSON.stringify(data.user));

        message.textContent = data.message;
        message.classList.add("success");

        window.location.href = data.user.role === "management"
            ? "/management/dashboard.html"
            : "/student/dashboard.html";

    } catch (error) {
        message.textContent = error.message;

    } finally {
        busy = false;
        button.disabled = false;
        managementTab.disabled = false;
        studentTab.disabled = false;
        button.textContent = originalText;
    }
}

function selectRegistrationSuccess(email, text) {
    busy = false;
    selectPortal("management");

    document.getElementById("loginEmail").value = email;

    const message = document.getElementById("loginMessage");

    message.textContent = text;
    message.classList.add("success");

    document.getElementById("loginPassword").focus();
}

loginForm.addEventListener("submit", event => {
    event.preventDefault();

    authenticate(loginForm, "login", {
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value
    }, "loginMessage");
});

registerForm.addEventListener("submit", event => {
    event.preventDefault();

    if (busy || otpSending) return;

    const name = document.getElementById("registerName").value.trim();
    const email = registerEmail.value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const message = document.getElementById("registerMessage");

    message.classList.remove("success");

    if (selectedRole === "management") {
        if (!officialEmail(email)) {
            message.textContent = "Official @atria.edu email required.";
            return;
        }

        if (email !== verifiedRequestEmail) {
            message.textContent = "Request an OTP for this email first.";
            return;
        }

        if (!/^[0-9]{6}$/.test(registerOTP.value.trim())) {
            message.textContent = "Enter a valid six-digit OTP.";
            return;
        }

        authenticate(registerForm, "register-management", {
            name,
            email,
            password,
            otp: registerOTP.value.trim()
        }, "registerMessage");

    } else {
        authenticate(registerForm, "register", {
            name,
            email,
            password
        }, "registerMessage");
    }
});

selectPortal("management");



