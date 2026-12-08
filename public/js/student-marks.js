(() => {

    const form = document.getElementById("marksForm");
    const workspace = document.getElementById("marksWorkspace");
    const container = document.getElementById("academicMarksContainer");
    const message = document.getElementById("marksMessage");
    const saveMessage = document.getElementById("marksSaveMessage");
    const saveButton = form.querySelector('[type="submit"]');

    const studentId = new URLSearchParams(location.search).get("id");

    const limits = {
        ia1: 40,
        ia2: 40,
        assignment: 20
    };

    let records = [];
    let saving = false;

    async function api(method = "GET", payload) {

        const response = await fetch(
            "/api/individual-assessments/" + encodeURIComponent(studentId),
            {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " + sessionStorage.getItem("token")
                },
                body: payload ? JSON.stringify(payload) : undefined
            }
        );

        if (response.status === 401) {
            sessionStorage.clear();
            location.replace("/");
            throw new Error("Session expired.");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Request failed.");
        }

        return result;
    }

    function readAssessment(row) {

        const result = {};

        for (const field of Object.keys(limits)) {
            const input = row.querySelector('[data-field="' + field + '"]');

            result[field] = input.value === ""
                ? null
                : Number(input.value);
        }

        return result;
    }

    function updateRow(row) {

        const values = readAssessment(row);

        const complete = Object.entries(values).every(
            ([field, value]) =>
                value !== null &&
                Number.isFinite(value) &&
                value >= 0 &&
                value <= limits[field]
        );

        const total = complete
            ? Number((values.ia1 + values.ia2 + values.assignment).toFixed(2))
            : null;

        const original = records.find(
            item => item.classroomId === row.dataset.classroomId
        );

        const unchanged = original && Object.keys(limits).every(
            field => original[field] === values[field]
        );

        const legacy = unchanged &&
            total === null &&
            typeof original.score === "number";

        const displayedTotal = legacy ? original.score : total;

        row.querySelector(".assessment-total").textContent =
            displayedTotal === null ? "--" : displayedTotal + "/100";

        row.querySelector(".assessment-status").textContent =
            legacy ? "Legacy total" : complete ? "Evaluated" : "Pending";

        return displayedTotal;
    }

    function updateStats() {

        const rows = [...container.querySelectorAll("tr[data-classroom-id]")];

        const scores = rows.map(updateRow)
            .filter(value => typeof value === "number");

        document.getElementById("marksSubjectCount").textContent =
            rows.length;

        document.getElementById("marksAverage").textContent =
            scores.length
                ? (scores.reduce((sum, score) => sum + score, 0)
                    / scores.length).toFixed(1) + "%"
                : "N/A";

        document.getElementById("marksHighest").textContent =
            scores.length ? Math.max(...scores) : "N/A";
    }

    function render() {

        container.replaceChildren();
        saveButton.disabled = records.length === 0;

        if (!records.length) {

            const cell = container.insertRow().insertCell();

            cell.colSpan = 6;
            cell.textContent =
                "No matching classrooms found. Create a classroom for this student's department, semester, section and academic year.";

            updateStats();
            return;
        }

        for (const record of records) {

            const row = container.insertRow();

            row.dataset.classroomId = record.classroomId;

            row.insertCell().textContent =
                record.subjectName + " (" + record.subjectCode + ")";

            for (const [field, max] of Object.entries(limits)) {

                const input = document.createElement("input");

                input.type = "number";
                input.min = "0";
                input.max = String(max);
                input.step = "0.01";
                input.dataset.field = field;
                input.className = "assessment-input";
                input.placeholder = "--";
                input.value = record[field] ?? "";

                input.setAttribute(
                    "aria-label",
                    record.subjectName + " " + field
                );

                input.addEventListener("input", updateStats);

                row.insertCell().appendChild(input);
            }

            row.insertCell().className = "assessment-total";
            row.insertCell().className = "assessment-status";
        }

        updateStats();
    }

    async function load() {

        message.textContent = "Loading student assessments...";

        try {

            const result = await api();

            const student = result.student;

            records = result.data;

            document.getElementById("marksStudentName").textContent =
                student.name;

            document.getElementById("marksStudentUSN").textContent =
                [
                    student.rollNumber,
                    student.department,
                    student.semester ? "Semester " + student.semester : "",
                    student.section ? "Section " + student.section : "",
                    student.academicYear
                ].filter(Boolean).join(" | ");

            document.getElementById("marksAvatar").textContent =
                student.name.trim().split(/\s+/)
                    .slice(0, 2)
                    .map(word => word.charAt(0))
                    .join("").toUpperCase();

            render();

            workspace.hidden = false;
            message.textContent = "";

            return true;

        } catch (error) {
            message.textContent = error.message;
            return false;
        }
    }

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (saving || !form.reportValidity()) return;

        const marks = [];

        for (const row of container.querySelectorAll("tr[data-classroom-id]")) {

            const values = readAssessment(row);

            const original = records.find(
                item => item.classroomId === row.dataset.classroomId
            );

            const changed = Object.keys(limits).some(
                field => values[field] !== original[field]
            );

            if (!changed) continue;

            if (
                typeof original.score === "number" &&
                Object.keys(limits).some(field => original[field] === null) &&
                Object.values(values).some(value => value === null)
            ) {
                saveMessage.textContent =
                    "Enter all three assessment marks before replacing a legacy total.";
                return;
            }

            marks.push({
                classroomId: row.dataset.classroomId,
                ...values
            });
        }

        if (!marks.length) {
            saveMessage.textContent = "No changes to save.";
            return;
        }

        saving = true;
        saveButton.textContent = "Saving Marks...";

        const controls = [...form.querySelectorAll("input, button")];
        controls.forEach(control => control.disabled = true);

        try {

            await api("PUT", { marks });

            const refreshed = await load();

            saveMessage.textContent = refreshed
                ? "Academic assessments saved successfully!"
                : "Marks saved. Refresh the page to reload records.";

        } catch (error) {
            saveMessage.textContent = error.message;
        } finally {
            saving = false;
            controls.forEach(control => control.disabled = false);
            saveButton.disabled = records.length === 0;
            saveButton.textContent = "Save Academic Marks";
        }
    });

    document.getElementById("reloadMarks")
        .addEventListener("click", () => {
            if (!saving) {
                render();
                saveMessage.textContent = "";
            }
        });

    if (sessionStorage.getItem("token")) {

        if (studentId && /^[a-f0-9]{24}$/i.test(studentId)) {
            load();
        } else {
            message.textContent = "Invalid student ID.";
        }
    }

})();
