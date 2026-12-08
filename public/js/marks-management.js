const marksSearch = document.getElementById("marksSearch");
const searchResults = document.getElementById("marksSearchResults");
const marksForm = document.getElementById("marksForm");
const marksWorkspace = document.getElementById("marksWorkspace");
const marksContainer = document.getElementById("academicMarksContainer");
const marksMessage = document.getElementById("marksMessage");
const saveMessage = document.getElementById("marksSaveMessage");

let students = [];
let selectedStudent = null;
let originalMarks = [];
let saving = false;
let selectionVersion = 0;

async function marksApi(endpoint, method = "GET", payload) {

    const response = await fetch(endpoint, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + sessionStorage.getItem("token")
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
        throw new Error(result.message || "Request failed.");
    }

    return result;
}

async function loadMarksStudents() {

    marksMessage.textContent = "Loading students...";

    try {
        let page = 1;
        let totalPages = 1;

        students = [];

        do {
            const result = await marksApi(
                "/api/students?limit=100&page=" + page
            );

            students.push(...result.data);
            totalPages = result.totalPages || 1;
            page++;

        } while (page <= totalPages);

        marksMessage.textContent = "";
        renderSearchResults();

    } catch (error) {
        marksMessage.textContent = error.message;
    }
}

function renderSearchResults() {

    const query = marksSearch.value.trim().toLowerCase();

    const matches = students.filter(student =>
        student.name.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query)
    ).slice(0, 10);

    searchResults.replaceChildren();

    if (!matches.length) {
        searchResults.textContent = "No matching students found.";
        return;
    }

    matches.forEach(student => {

        const card = document.createElement("div");
        card.className = "marks-search-card";

        const avatar = document.createElement("span");
        avatar.className = "student-initials";
        avatar.textContent = student.name.trim().split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("").toUpperCase();

        const info = document.createElement("div");
        info.className = "marks-search-info";

        const name = document.createElement("strong");
        name.textContent = student.name;

        const usn = document.createElement("p");
        usn.textContent = student.rollNumber;

        const button = document.createElement("button");
        button.className = "marks-select-button";
        button.textContent = "Select";

        button.addEventListener("click", () => {
            location.href = "/management/student-marks.html?id=" + encodeURIComponent(student._id);
        });

        info.append(name, usn);
        card.append(avatar, info, button);
        searchResults.appendChild(card);
    });
}

async function selectStudent(id) {

    const version = ++selectionVersion;
    marksWorkspace.hidden = true;
    marksMessage.textContent = "Loading academic marks...";

    try {
        const result = await marksApi("/api/students/" + id);

        if (version !== selectionVersion) return;

        selectedStudent = result.data;
        originalMarks = selectedStudent.marks || [];

        document.getElementById("marksStudentName").textContent =
            selectedStudent.name;

        document.getElementById("marksStudentUSN").textContent =
            selectedStudent.rollNumber;

        document.getElementById("marksAvatar").textContent =
            selectedStudent.name.trim().split(/\s+/)
                .slice(0, 2)
                .map(word => word.charAt(0))
                .join("").toUpperCase();

        renderMarks(originalMarks);

        marksWorkspace.hidden = false;
        marksMessage.textContent = "";
        saveMessage.textContent = "";

    } catch (error) {
        if (version === selectionVersion) {
            marksMessage.textContent = error.message;
        }
    }
}

function createMarkRow(subjectValue = "", scoreValue = "") {

    const row = document.createElement("div");
    row.className = "student-mark-row";

    const subject = document.createElement("input");
    subject.type = "text";
    subject.className = "subject-name";
    subject.placeholder = "Subject Name";
    subject.value = subjectValue;
    subject.required = true;
    subject.setAttribute("aria-label", "Subject name");

    const score = document.createElement("input");
    score.type = "number";
    score.className = "subject-score";
    score.placeholder = "Marks (0-100)";
    score.min = "0";
    score.max = "100";
    score.step = "0.01";
    score.value = scoreValue;
    score.required = true;
    score.setAttribute("aria-label", "Subject marks");

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-subject-btn";
    remove.textContent = "Remove";

    remove.addEventListener("click", () => {
        if (saving) return;
        row.remove();
        updateMarksStats();
    });

    score.addEventListener("input", updateMarksStats);

    row.append(subject, score, remove);
    marksContainer.appendChild(row);

    updateMarksStats();
}

function renderMarks(marks) {

    marksContainer.replaceChildren();

    marks.forEach(mark => {
        createMarkRow(mark.subject, mark.score);
    });

    updateMarksStats();
}

function updateMarksStats() {

    const scores = [...marksContainer.querySelectorAll(".subject-score")]
        .filter(input => input.value !== "" && input.validity.valid)
        .map(input => Number(input.value))
        .filter(value => Number.isFinite(value) && value >= 0 && value <= 100);

    const average = scores.length
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : null;

    document.getElementById("marksSubjectCount").textContent =
        marksContainer.querySelectorAll(".student-mark-row").length;

    document.getElementById("marksAverage").textContent =
        average === null ? "N/A" : average.toFixed(1) + "%";

    document.getElementById("marksHighest").textContent =
        scores.length ? Math.max(...scores) : "N/A";
}

document.getElementById("addMarkSubject")
    .addEventListener("click", () => {
        if (selectedStudent && !saving) createMarkRow();
    });

document.getElementById("reloadMarks")
    .addEventListener("click", () => {
        if (saving) return;
        renderMarks(originalMarks);
        saveMessage.textContent = "";
    });

marksSearch.addEventListener("input", renderSearchResults);

marksForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedStudent || saving) return;

    const marks = [];
    const subjects = new Set();

    saveMessage.classList.remove("success");
    saveMessage.textContent = "";

    for (const row of marksContainer.querySelectorAll(".student-mark-row")) {

        const subject = row.querySelector(".subject-name").value.trim();
        const rawScore = row.querySelector(".subject-score").value;
        const score = Number(rawScore);

        if (!subject || rawScore === "" ||
            !Number.isFinite(score) || score < 0 || score > 100) {

            saveMessage.textContent = "Enter valid subjects and marks between 0 and 100.";
            return;
        }

        if (subjects.has(subject.toLowerCase())) {
            saveMessage.textContent = "Duplicate subjects are not allowed.";
            return;
        }

        subjects.add(subject.toLowerCase());
        marks.push({ subject, score });
    }

    const button = marksForm.querySelector('[type="submit"]');

    saving = true;
    button.disabled = true;
    button.textContent = "Saving Marks...";

    const controls = [...marksWorkspace.querySelectorAll("input, button")];
    controls.forEach(control => control.disabled = true);

    try {

        await marksApi(
            "/api/students/" + selectedStudent._id,
            "PATCH",
            { marks }
        );

        originalMarks = marks.map(mark => ({ ...mark }));

        saveMessage.textContent = "Academic marks updated successfully!";
        saveMessage.classList.add("success");

        updateMarksStats();

    } catch (error) {
        saveMessage.textContent = error.message;

    } finally {
        saving = false;
        controls.forEach(control => control.disabled = false);
        button.textContent = "Save Academic Marks";
    }
});

if (sessionStorage.getItem("token")) {
    loadMarksStudents();
}

