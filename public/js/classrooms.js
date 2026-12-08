(() => {
    const dialog = document.getElementById("classroomDialog");
    const form = document.getElementById("classroomForm");
    const grid = document.getElementById("classroomGrid");
    const message = document.getElementById("classroomMessage");
    const createMessage = document.getElementById("createClassroomMessage");
    const saveButton = document.getElementById("saveClassroom");

    let classrooms = [];
    let saving = false;

    function showMessage(element, text, success = false) {
        element.textContent = text;
        element.classList.toggle("success", success);
    }

    // API CONNECTION
    async function classroomApi(path = "", method = "GET", payload) {
        const response = await fetch("/api/classrooms" + path, {
            method,
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " +
                    sessionStorage.getItem("token")
            },
            body: payload ? JSON.stringify(payload) : undefined
        });

        if (response.status === 401) {
            sessionStorage.clear();
            location.replace("/");
            throw new Error("Session expired.");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Classroom request failed.");
        }

        return result;
    }

    // CLASSROOM STATISTICS
    function updateStats() {
        const active = classrooms.filter(item => item.isActive);

        document.getElementById("classroomCount").textContent =
            active.length;

        document.getElementById("classroomStudentCount").textContent =
            active.reduce((total, item) =>
                total + Number(item.studentCount || 0), 0);

        document.getElementById("classroomSubjectCount").textContent =
            new Set(active.map(item => item.subjectCode)).size;
    }

    function createElement(tag, text, className) {
        const element = document.createElement(tag);

        if (text !== undefined) element.textContent = text;
        if (className) element.className = className;

        return element;
    }

    // DISPLAY CLASSROOMS
    function renderClassrooms() {
        const search = document.getElementById("classroomSearch")
            .value.trim().toLowerCase();

        const status = document.getElementById("classroomStatus").value;

        const filtered = classrooms.filter(item => {

            const searchText = [
                item.subjectName,
                item.subjectCode,
                item.department,
                item.semester,
                item.section,
                item.department + " " + item.semester + item.section
            ].join(" ").toLowerCase();

            const matchesStatus =
                status === "all" ||
                (status === "active" && item.isActive) ||
                (status === "archived" && !item.isActive);

            return matchesStatus && searchText.includes(search);
        });

        grid.replaceChildren();

        if (!filtered.length) {
            const empty = createElement("div", undefined, "classroom-empty");

            empty.append(
                createElement("h3", "No classrooms found"),
                createElement("p", "Create a classroom or change your filters.")
            );

            grid.appendChild(empty);
            return;
        }

        filtered.forEach(item => {
            const card = createElement("article", undefined, "classroom-card");

            const code = createElement(
                "span", item.subjectCode, "classroom-code"
            );

            const heading = createElement("h3", item.subjectName);

            const academic = createElement(
                "p",
                item.department +
                " | Semester " + item.semester +
                " | Section " + item.section
            );

            

            const count = createElement(
                "p", (item.studentCount || 0) + " Matching Students"
            );

            const state = createElement(
                "span",
                item.isActive ? "Active" : "Archived",
                item.isActive ? "classroom-active" : "classroom-archived"
            );

            const actions = createElement(
                "div", undefined, "classroom-card-actions"
            );

            const open = createElement(
                "button", "Open Classroom", "directory-add-btn"
            );

            open.type = "button";

            open.addEventListener("click", () => {
    location.href = "/management/classroom.html?id=" +
        encodeURIComponent(item._id);
});

            const archive = createElement(
                "button",
                item.isActive ? "Archive" : "Restore",
                "secondary-form-btn"
            );

            archive.type = "button";

            archive.addEventListener("click", async () => {
                const action = item.isActive ? "archive" : "restore";

                if (!window.confirm(
                    "Do you want to " + action + " this classroom?"
                )) return;

                archive.disabled = true;

                try {
                    await classroomApi(
                        "/" + encodeURIComponent(item._id) + "/" + action,
                        "PATCH"
                    );

                    await loadClassrooms();

                    showMessage(
                        message,
                        "Classroom " +
                        (action === "archive" ? "archived" : "restored") +
                        " successfully.",
                        true
                    );

                } catch (error) {
                    showMessage(message, error.message);
                } finally {
                    archive.disabled = false;
                }
            });

            actions.append(open, archive);

            card.append(
                code, heading, academic,
                count, state, actions
            );

            grid.appendChild(card);
        });
    }

    // LOAD FACULTY CLASSROOMS
    async function loadClassrooms() {
        const result = await classroomApi();

        classrooms = result.data || [];

        updateStats();
        renderClassrooms();
    }

    // OPEN CREATE CLASSROOM
    document.getElementById("createClassroomButton")
        .addEventListener("click", () => {
            form.reset();
            showMessage(createMessage, "");
            dialog.showModal();
        });

    function closeDialog() {
        if (!saving) dialog.close();
    }

    document.getElementById("closeClassroomDialog")
        .addEventListener("click", closeDialog);

    document.getElementById("cancelClassroom")
        .addEventListener("click", closeDialog);

    dialog.addEventListener("cancel", event => {
        if (saving) event.preventDefault();
    });

    // MULTI-SECTION CLASSROOM CREATION
    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (saving) return;

        const sections = Array.from(
            form.querySelectorAll('input[name="section"]:checked')
        ).map(input => input.value);

        const payload = {
            department: document.getElementById("classDepartment").value,
            semester: Number(document.getElementById("classSemester").value),
            subjectName: document.getElementById("classSubject").value.trim(),
            subjectCode: document.getElementById("classSubjectCode")
                .value.trim().toUpperCase(),
        };

        if (!sections.length) {
            showMessage(createMessage, "Select at least one section.");
            return;
        }

        if (!payload.subjectName || !payload.subjectCode) {
            showMessage(createMessage, "Complete all subject details.");
            return;
        }

        saving = true;
        saveButton.disabled = true;
        saveButton.textContent = "Creating Classrooms...";

        let created = 0;
        const failures = [];

        try {
            for (const section of sections) {
                try {
                    await classroomApi("", "POST", {
                        ...payload,
                        section
                    });

                    created++;

                } catch (error) {
                    failures.push(
                        "Section " + section + ": " + error.message
                    );
                }
            }

            await loadClassrooms();

            if (failures.length) {
                showMessage(
                    createMessage,
                    created + " classroom(s) created. " +
                    failures.join(" | ")
                );
            } else {
                dialog.close();
                form.reset();

                showMessage(
                    message,
                    created + " classroom(s) created successfully.",
                    true
                );
            }

        } catch (error) {
            showMessage(
                createMessage,
                created + " classroom(s) created. " +
                error.message
            );

        } finally {
            saving = false;
            saveButton.disabled = false;
            saveButton.textContent = "Create Classroom";
        }
    });

    document.getElementById("classroomSearch")
        .addEventListener("input", renderClassrooms);

    document.getElementById("classroomStatus")
        .addEventListener("change", renderClassrooms);

    if (sessionStorage.getItem("token")) {
        loadClassrooms().catch(error => {
            grid.replaceChildren();
            showMessage(message, error.message);
        });
    }
})();


