const forgotForm = document.getElementById("forgotForm");
const resetForm = document.getElementById("resetForm");
const message = document.getElementById("recoveryMessage");

function showMessage(text, success = false) {
    message.textContent = text;
    message.classList.toggle("success", success);
}

async function submitRequest(form, endpoint, payload) {
    const button = form.querySelector('[type="submit"]');
    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Processing...";
    showMessage("");

    try {
        const response = await fetch("/api/auth/" + endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Request failed.");
        }

        showMessage(data.message, true);
        form.reset();

        return true;

    } catch (error) {
        showMessage(error.message);
        return false;

    } finally {
        button.disabled = false;
        button.textContent = originalText;
    }
}

if (forgotForm) {
    forgotForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document
            .getElementById("recoveryEmail")
            .value.trim();

        await submitRequest(forgotForm, "forgot-password", {
            email
        });
    });
}

if (resetForm) {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    window.history.replaceState(
        null, "", window.location.pathname
    );

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
        showMessage("Invalid reset link. Request a new link.");

        resetForm.querySelector(
            '[type="submit"]'
        ).disabled = true;
    }

    resetForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const password = document
            .getElementById("newPassword").value;

        const confirmPassword = document
            .getElementById("confirmPassword").value;

        if (!token || !/^[a-f0-9]{64}$/.test(token)) {
            showMessage("Invalid reset link.");
            return;
        }

        if (password.length < 8) {
            showMessage("Password must contain at least 8 characters.");
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            showMessage("Password must not exceed 72 bytes.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.");
            return;
        }

        const success = await submitRequest(
            resetForm,
            "reset-password",
            { token, password }
        );

        if (success) {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("refreshToken");
            sessionStorage.removeItem("user");

            resetForm.querySelector(
                '[type="submit"]'
            ).disabled = true;

            showMessage(
                "Password reset successful. Redirecting to login...",
                true
            );

            setTimeout(() => {
                window.location.href = "/";
            }, 2500);
        }
    });
}
