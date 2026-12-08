(() => {

    const classroomId =
        new URLSearchParams(location.search).get("id");

    const table = document.getElementById("subjectMarksTable");
    const saveButton = document.getElementById("saveSubjectMarks");
    const message = document.getElementById("subjectMarksMessage");
    const searchInput = document.getElementById("searchMarksStudent");

    const limits = {
        ia1: 40,
        ia2: 40,
        assignment: 20
    };

    let students = [];
    let drafts = new Map();
    let classroomActive = false;
    let busy = false;
    let loaded = false;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function originalValues(student) {
        return Object.fromEntries(
            Object.keys(limits).map(field => [
                field,
                student[field] == null
                    ? ""
                    : String(student[field])
            ])
        );
    }

    function getDraft(student) {
        return drafts.get(student.studentId);
    }

    function isChanged(student) {

        const draft = getDraft(student);
        const original = originalValues(student);

        return Object.keys(limits).some(
            field => draft[field] !== original[field]
        );
    }

    function validValue(value, max) {

        return value === "" || (
            Number.isFinite(Number(value)) &&
            Number(value) >= 0 &&
            Number(value) <= max
        );
    }

    function hasLegacyScore(student) {

        return typeof student.score === "number" &&
            Object.keys(limits).some(
                field => student[field] == null
            );
    }

    function getResult(student) {

        const draft = getDraft(student);

        const invalid = Object.entries(limits).some(
            ([field, max]) =>
                !validValue(draft[field], max)
        );

        if (invalid) {
            return {
                score: null,
                status: "Invalid",
                className: "mark-invalid"
            };
        }

        const complete = Object.keys(limits).every(
            field => draft[field] !== ""
        );

        if (complete) {
            return {
                score: Number(
                    (
                        Number(draft.ia1) +
                        Number(draft.ia2) +
                        Number(draft.assignment)
                    ).toFixed(2)
                ),
                status: "Evaluated",
                className: "mark-entered"
            };
        }

        if (hasLegacyScore(student) && !isChanged(student)) {
            return {
                score: student.score,
                status: "Legacy total",
                className: "mark-entered"
            };
        }

        return {
            score: null,
            status: "Pending",
            className: "mark-pending"
        };
    }

    async function marksApi(method = "GET", payload) {

        const response = await fetch(
            "/api/subject-marks/" +
                encodeURIComponent(classroomId),
            {
                method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " +
                        sessionStorage.getItem("token")
                },
                body: payload
                    ? JSON.stringify(payload)
                    : undefined
            }
        );

        if (response.status === 401) {
            sessionStorage.clear();
            location.replace("/");
            throw new Error("Session expired.");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Marks request failed."
            );
        }

        return result;
    }

    function updateStatistics() {

        const scores = students.map(
            student => getResult(student).score
        ).filter(
            score => typeof score === "number"
        );

        const average = scores.length
            ? scores.reduce((a, b) => a + b, 0) / scores.length
            : null;

        const changed = students.filter(isChanged).length;

        document.getElementById("classAverage").textContent =
            average === null
                ? "--"
                : average.toFixed(1) + "%";

        document.getElementById("marksEntered").textContent =
            scores.length;

        document.getElementById("pendingMarks").textContent =
            students.length - scores.length;

        document.getElementById("marksProgress").textContent =
            scores.length + " of " +
            students.length + " evaluated | " +
            changed + " unsaved changes";

        saveButton.disabled =
            !loaded ||
            !classroomActive ||
            busy ||
            changed === 0;
    }

    function renderMarks() {

        const search = searchInput.value.trim().toLowerCase();

        const filtered = students.filter(student =>
            student.name.toLowerCase().includes(search) ||
            student.rollNumber.toLowerCase().includes(search)
        );

        table.replaceChildren();

        filtered.forEach((student) => {

            const row = table.insertRow();

            [
                students.indexOf(student) + 1,
                student.name,
                student.rollNumber
            ].forEach(value => {
                row.insertCell().textContent = value;
            });

            const draft = getDraft(student);

            const inputs = [];

            for (const [field, max] of Object.entries(limits)) {

                const input = document.createElement("input");

                input.type = "number";
                input.min = "0";
                input.max = String(max);
                input.step = "0.01";
                input.placeholder = "--";
                input.className = "subject-mark-input";
                input.disabled = !classroomActive || busy;
                input.value = draft[field];

                input.setAttribute(
                    "aria-label",
                    field + " for " + student.rollNumber
                );

                input.classList.toggle(
                    "invalid",
                    !validValue(draft[field], max)
                );

                row.insertCell().appendChild(input);
                inputs.push({ input, field, max });
            }

            const total = row.insertCell();
            const status = row.insertCell();

            total.className = "classroom-assessment-total";

            function updateRow() {

                const result = getResult(student);

                total.textContent = result.score === null
                    ? "--"
                    : result.score + "/100";

                status.textContent = result.status;
                status.className = result.className;
            }

            inputs.forEach(({ input, field, max }) => {

                input.addEventListener("input", () => {

                    draft[field] =
                        input.validity.badInput
                            ? "invalid"
                            : input.value;

                    input.classList.toggle(
                        "invalid",
                        !validValue(draft[field], max)
                    );

                    updateRow();
                    updateStatistics();
                });
            });

            updateRow();
        });

        if (!filtered.length) {

            const cell = table.insertRow().insertCell();

            cell.colSpan = 8;
            cell.textContent = "No matching students found.";
        }

        updateStatistics();
    }

    async function loadMarks() {

        loaded = false;
        saveButton.disabled = true;

        try {

            const result = await marksApi();

            students = result.data || [];
            classroomActive = result.isActive;

            drafts = new Map(
                students.map(student => [
                    student.studentId,
                    originalValues(student)
                ])
            );

            loaded = true;

            renderMarks();

            showMessage(
                classroomActive
                    ? ""
                    : "Archived classroom. Marks are read-only."
            );

            return true;

        } catch (error) {

            showMessage(error.message);

            return false;
        }
    }

    saveButton.addEventListener("click", async () => {

        if (busy || !loaded || !classroomActive) return;

        const marks = [];

        for (const student of students) {

            if (!isChanged(student)) continue;

            const draft = getDraft(student);

            const record = {
                studentId: student.studentId
            };

            for (const [field, max] of Object.entries(limits)) {

                if (!validValue(draft[field], max)) {

                    showMessage(
                        "Invalid " + field +
                        " marks for " + student.rollNumber +
                        ". Maximum: " + max
                    );

                    return;
                }

                record[field] = draft[field] === ""
                    ? null
                    : Number(draft[field]);
            }

            if (
                hasLegacyScore(student) &&
                Object.keys(limits).some(
                    field => record[field] === null
                )
            ) {
                showMessage(
                    "Enter all three assessments before replacing " +
                    "the legacy total for " + student.rollNumber
                );

                return;
            }

            marks.push(record);
        }

        if (!marks.length) {
            showMessage("No changes to save.");
            return;
        }

        if (marks.length > 200) {
            showMessage("Maximum 200 changed records per submission.");
            return;
        }

        busy = true;
        saveButton.textContent = "Saving Marks...";
        renderMarks();

        try {

            const result = await marksApi("PUT", { marks });

            const refreshed = await loadMarks();

            showMessage(
                refreshed
                    ? result.saved + " student assessment(s) saved successfully."
                    : "Marks saved. Reload the page before making further changes.",
                refreshed
            );

        } catch (error) {

            showMessage(error.message);

        } finally {

            busy = false;
            saveButton.textContent = "Save All Marks";
            renderMarks();
        }
    });

    searchInput.addEventListener("input", renderMarks);

    window.addEventListener("beforeunload", event => {

        if (busy || students.some(isChanged)) {

            event.preventDefault();
            event.returnValue = "";
        }
    });

    if (
        classroomId &&
        /^[a-f0-9]{24}$/i.test(classroomId) &&
        sessionStorage.getItem("token")
    ) {
        loadMarks();
    } else {
        showMessage("Invalid classroom or session.");
    }

})();
