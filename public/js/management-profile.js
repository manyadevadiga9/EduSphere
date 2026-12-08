(() => {
    const form = document.getElementById("profileForm");
    const nameInput = document.getElementById("fullName");
    const editButton = document.getElementById("editProfile");
    const saveButton = document.getElementById("saveProfile");
    const cancelButton = document.getElementById("cancelProfile");
    const message = document.getElementById("profileMessage");

    let currentProfile = null;

    async function profileApi(method = "GET", data) {
        const response = await fetch("/api/profile", {
            method,
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " +
                    sessionStorage.getItem("token")
            },
            body: data ? JSON.stringify(data) : undefined
        });

        if (response.status === 401) {
            sessionStorage.clear();
            location.replace("/");
            throw new Error("Session expired");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Request failed");
        }

        return result;
    }

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function formatDate(value) {
        if (!value) return "Unavailable";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Unavailable"
            : date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }

    function displayProfile(profile) {
        currentProfile = profile;

        const initials = (profile.name || "A")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        document.getElementById("profileName").textContent =
            profile.name;

        document.getElementById("profileAvatar").textContent =
            initials;

        document.getElementById("profileStatus").textContent =
            "Active Account";

        nameInput.value = profile.name;

        document.getElementById("profileEmail").value =
            profile.email;

        document.getElementById("memberSince").textContent =
            formatDate(profile.createdAt);

        document.getElementById("lastUpdated").textContent =
            formatDate(profile.updatedAt);

        document.getElementById("adminName").textContent =
            profile.name;

        document.getElementById("adminAvatar").textContent =
            initials;

        const storedUser = JSON.parse(
            sessionStorage.getItem("user") || "{}"
        );

        sessionStorage.setItem("user", JSON.stringify({
            ...storedUser,
            name: profile.name,
            email: profile.email,
            role: profile.role
        }));

        editButton.disabled = false;
    }

    function setEditing(editing) {
        nameInput.disabled = !editing;

        editButton.hidden = editing;
        saveButton.hidden = !editing;
        cancelButton.hidden = !editing;

        if (editing) {
            nameInput.focus();
        }
    }

    async function loadProfile() {
        try {
            const result = await profileApi();
            displayProfile(result.data);
        } catch (error) {
            showMessage(error.message);

            document.getElementById("profileStatus")
                .textContent = "Unable to load account";
        }
    }

    editButton.addEventListener("click", () => {
        showMessage("");
        setEditing(true);
    });

    cancelButton.addEventListener("click", () => {
        if (currentProfile) {
            nameInput.value = currentProfile.name;
        }

        setEditing(false);
        showMessage("");
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const name = nameInput.value.trim();

        if (name.length < 2 || name.length > 100) {
            showMessage("Enter a valid full name.");
            return;
        }

        saveButton.disabled = true;
        cancelButton.disabled = true;
        nameInput.disabled = true;

        showMessage("Saving profile...");

        try {
            const result = await profileApi("PATCH", { name });

            displayProfile(result.data);
            setEditing(false);

            showMessage("Profile updated successfully.", true);

        } catch (error) {
            nameInput.disabled = false;
            showMessage(error.message);

        } finally {
            saveButton.disabled = false;
            cancelButton.disabled = false;
        }
    });

    if (sessionStorage.getItem("token")) {
        loadProfile();
    }
})();
