(() => {

    const form = document.getElementById("changePasswordForm");
    const current = document.getElementById("currentPassword");
    const password = document.getElementById("newPassword");
    const confirm = document.getElementById("confirmPassword");
    const button = document.getElementById("updatePassword");
    const message = document.getElementById("settingsMessage");
    const strengthBar = document.getElementById("strengthBar");
    const strengthLabel = document.getElementById("strengthLabel");
    const logout = document.getElementById("settingsLogout");

    if (typeof window.studentApi !== "function") return;

    let saving = false;

    function signOut() {

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("user");

        location.replace("/");
    }

    function showMessage(text, success = false) {

        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function validate() {

        const value = password.value;

        let strength = 0;

        if (value.length >= 8) strength++;
        if (/[A-Z]/.test(value)) strength++;
        if (/[a-z]/.test(value)) strength++;
        if (/[0-9]/.test(value)) strength++;
        if (/[^A-Za-z0-9]/.test(value)) strength++;

        strengthBar.style.width = strength * 20 + "%";

        strengthBar.style.background =
            strength <= 2 ? "#ef4444" :
            strength <= 3 ? "#fbbf24" :
            "#34d399";

        strengthLabel.textContent = !value
            ? "Password strength"
            : strength <= 2
                ? "Weak"
                : strength <= 3
                    ? "Moderate"
                    : "Strong";

        const bytes = new TextEncoder().encode(value).length;

        button.disabled =
            saving ||
            !current.value ||
            value.length < 8 ||
            bytes > 72 ||
            value === current.value ||
            value !== confirm.value;
    }

    document.querySelectorAll(".password-toggle")
        .forEach(toggle => {

            toggle.addEventListener("click", () => {

                const input =
                    document.getElementById(toggle.dataset.target);

                const visible = input.type === "password";

                input.type = visible ? "text" : "password";

                toggle.textContent = visible ? "Hide" : "Show";
            });
        });

    [current, password, confirm].forEach(input => {
        input.addEventListener("input", validate);
    });

    logout.disabled = false;

    logout.addEventListener("click", signOut);

    form.addEventListener("submit", async event => {

        event.preventDefault();

        validate();

        if (button.disabled || saving) return;

        saving = true;

        button.disabled = true;
        button.textContent = "Updating Password...";

        showMessage("");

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
                    body: JSON.stringify({
                        currentPassword: current.value,
                        newPassword: password.value,
                        confirmPassword: confirm.value
                    })
                }
            );

            if (response.status === 401) {
                signOut();
                return;
            }

            const result = await response.json();

            if (!response.ok || !result.success) {

                throw new Error(
                    result.message || "Unable to change password."
                );
            }

            form.reset();

            showMessage(
                "Password changed successfully. Please sign in again.",
                true
            );

            button.textContent = "Password Updated";

            setTimeout(signOut, 1500);

        } catch (error) {

            saving = false;

            showMessage(error.message);

            button.textContent = "Update Password";

            validate();
        }
    });

    validate();

})();
