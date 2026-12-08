(() => {
    const form = document.getElementById("changePasswordForm");
    const currentPassword = document.getElementById("currentPassword");
    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const updateButton = document.getElementById("updatePassword");
    const message = document.getElementById("settingsMessage");
    const strengthBar = document.getElementById("strengthBar");
    const strengthLabel = document.getElementById("strengthLabel");
    const logoutButton = document.getElementById("settingsLogout");

    let processing = false;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function logout() {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("user");
        location.replace("/");
    }

    document.querySelectorAll(".password-toggle")
        .forEach(button => {
            button.addEventListener("click", () => {
                const input = document.getElementById(
                    button.dataset.target
                );

                const visible = input.type === "text";

                input.type = visible ? "password" : "text";
                button.textContent = visible ? "Show" : "Hide";
            });
        });

    function updateStrength() {
        const password = newPassword.value;

        strengthBar.className = "";

        if (!password) {
            strengthLabel.textContent = "Password strength";
            return;
        }

        let score = 0;

        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[a-z]/.test(password) &&
            /[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password) &&
            /[^a-zA-Z0-9]/.test(password)) score++;

        const levels = ["weak", "weak", "fair", "good", "strong"];
        const level = levels[score];

        strengthBar.className = level;

        strengthLabel.textContent =
            "Estimated strength: " +
            level.charAt(0).toUpperCase() +
            level.slice(1);
    }

    function validateFields() {
        updateStrength();

        updateButton.disabled =
            processing ||
            !currentPassword.value ||
            newPassword.value.length < 8 ||
            !confirmPassword.value ||
            newPassword.value !== confirmPassword.value ||
            currentPassword.value === newPassword.value ||
            new TextEncoder().encode(newPassword.value).length > 72;
    }

    [currentPassword, newPassword, confirmPassword]
        .forEach(input => {
            input.addEventListener("input", () => {
                showMessage("");
                validateFields();

                if (confirmPassword.value &&
                    newPassword.value !== confirmPassword.value) {
                    showMessage("New passwords do not match.");
                }
            });
        });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (processing || updateButton.disabled) return;

        processing = true;
        updateButton.disabled = true;
        updateButton.textContent = "Updating Password...";

        showMessage("Verifying your current password...");

        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 20000);

        try {
            const response = await fetch(
                "/api/settings/change-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " +
                            sessionStorage.getItem("token")
                    },
                    signal: controller.signal,
                    body: JSON.stringify({
                        currentPassword: currentPassword.value,
                        newPassword: newPassword.value,
                        confirmPassword: confirmPassword.value
                    })
                }
            );

            if (response.status === 401) {
                logout();
                return;
            }

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Password change failed."
                );
            }

            form.reset();

            showMessage(
                "Password updated successfully. Please sign in again.",
                true
            );

            updateButton.disabled = true;

            setTimeout(logout, 2000);

        } catch (error) {
            processing = false;

            if (error.name === "AbortError") {
                showMessage(
                    "Request timed out. Password change status is unknown. Check your connection before trying again."
                );
            } else {
                showMessage(error.message);
            }

            validateFields();

        } finally {
            clearTimeout(timeout);
            updateButton.textContent = "Update Password";
        }
    });

    logoutButton.addEventListener("click", logout);
    logoutButton.disabled = false;

    validateFields();
})();
