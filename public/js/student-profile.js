(() => {

    const workspace =
        document.getElementById("academicWorkspace");

    const message =
        document.getElementById("academicMessage");

    const enrollmentPage =
        location.pathname.endsWith("/enrollment.html");

    function element(tag, text, className) {

        const node = document.createElement(tag);

        if (text !== undefined) {
            node.textContent = text;
        }

        if (className) {
            node.className = className;
        }

        return node;
    }

    function formatDate(value) {

        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function informationGrid(items) {

        const grid = element(
            "div", undefined,
            "student-personal-grid"
        );

        items.forEach(([label, value]) => {

            const field = element(
                "div", undefined,
                "student-personal-field"
            );

            field.append(
                element("span", label),
                element("strong",
                    value ?? "Not available")
            );

            grid.appendChild(field);
        });

        return grid;
    }

    function renderEnrollment(profile) {

        const panel = element(
            "section", undefined,
            "dashboard-panel"
        );

        panel.append(
            element("h2", "Academic Enrollment"),

            element("p",
                profile.isActive
                    ? "Active Student"
                    : "Inactive Student",
                profile.isActive
                    ? "student-mark-evaluated"
                    : "student-mark-pending"),

            informationGrid([
                ["USN", profile.rollNumber],
                ["Department", profile.department],
                ["Semester", profile.semester
                    ? "Semester " + profile.semester
                    : null],
                ["Section", profile.section],
                ["Academic Year", profile.academicYear],
                ["Enrollment Date",
                    formatDate(profile.enrolledAt)]
            ])
        );

        workspace.appendChild(panel);

        const notice = element(
            "section", undefined,
            "dashboard-panel student-information-notice"
        );

        notice.append(
            element("h3", "Verified Academic Record"),
            element("p",
                "Your enrollment information is maintained by management. Contact management if any details are incorrect.")
        );

        workspace.appendChild(notice);
    }

    function renderProfile(account, profile) {

        const panel = element(
            "section", undefined,
            "dashboard-panel"
        );

        const header = element(
            "div", undefined,
            "student-personal-header"
        );

        const name = profile?.name || account.name || "Student";

        const initials = name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("");

        const avatar = element(
            "div", initials,
            "student-personal-avatar"
        );

        const identity = element("div");

        const status =
            account.approvalStatus === "approved" &&
            account.isLinked
                ? "Approved Account"
                : account.approvalStatus === "rejected"
                    ? "Account Not Approved"
                    : "Approval Pending";

        identity.append(
            element("h2", name),
            element("p",
                profile?.rollNumber || "Student Account"),
            element("p", status,
                status === "Approved Account"
                    ? "student-mark-evaluated"
                    : "student-mark-pending")
        );

        header.append(avatar, identity);

        panel.append(
            header,

            informationGrid([
                ["Full Name", name],
                ["Email Address", account.email],
                ["Account Role", "Student"],
                ["Department", profile?.department],
                ["Account Status", status]
            ])
        );

        workspace.appendChild(panel);

        const security = element(
            "section", undefined, "dashboard-panel"
        );

        const settings = element(
            "a", "Open Settings", "directory-add-btn"
        );

        settings.href = "/student/settings.html";

        security.append(
            element("h2", "Account Security"),
            element("p",
                "Manage your account password."),
            settings
        );

        workspace.appendChild(security);
    }

    async function loadProfile() {

        message.textContent = "Loading student information...";

        try {

            const result = await studentApi("account");
            const account = result.data;

            let profile = null;

            if (
                account.approvalStatus === "approved" &&
                account.isLinked
            ) {
                const response = await studentApi("profile");
                profile = response.data;
            }

            workspace.replaceChildren();

            if (enrollmentPage) {

                if (!profile) {
                    message.textContent =
                        "Your academic enrollment is unavailable until management approves and links your account.";
                    return;
                }

                renderEnrollment(profile);

            } else {

                renderProfile(account, profile);
            }

            message.textContent = "";

        } catch (error) {

            workspace.replaceChildren();
            message.textContent = error.message;
        }
    }

    if (typeof window.studentApi === "function") {
        loadProfile();
    }

})();
