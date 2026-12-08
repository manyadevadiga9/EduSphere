const editForm = document.getElementById("editStudentForm");
const editMarks = document.getElementById("marksContainer");
const editMessage = document.getElementById("addStudentMessage");
const studentId = new URLSearchParams(location.search).get("id");
const saveButton = editForm.querySelector('[type="submit"]');

let studentLoaded = false;
saveButton.disabled = true;

function showEditMessage(text, success = false) {
    editMessage.textContent = text;
    editMessage.classList.toggle("success", success);
}

async function editApi(method, payload) {
    const response = await fetch("/api/students/" + studentId, {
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
        throw new Error("Session expired");
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed");
    }

    return result;
}

function createSubjectRow(subjectValue = "", scoreValue = "") {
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

    remove.addEventListener("click", () => row.remove());

    row.append(subject, score, remove);
    editMarks.appendChild(row);
}

document.getElementById("addSubject").addEventListener("click", () => {
    if (studentLoaded) createSubjectRow();
});

async function loadEditStudent() {

    if (!studentId || !/^[a-f0-9]{24}$/i.test(studentId)) {
        showEditMessage("Invalid student ID.");
        return;
    }

    showEditMessage("Loading student details...");

    try {
        const result = await editApi("GET");
        const student = result.data;

        document.getElementById("studentName").value = student.name;
        document.getElementById("rollNumber").value = student.rollNumber;
        document.getElementById("studentEmail").value = student.email;

        document.getElementById("enrolledAt").value =
            student.enrolledAt ? student.enrolledAt.slice(0, 10) : "";

        document.getElementById("studentStatus").value =
            String(student.isActive);

        document.getElementById("department").value =
            student.department || "";

        document.getElementById("semester").value =
            student.semester || "";

        document.getElementById("section").value =
            student.section || "";

        document.getElementById("academicYear").value =
            student.academicYear || "";

        editMarks.replaceChildren();

        (student.marks || []).forEach(mark => {
            createSubjectRow(mark.subject, mark.score);
        });

        studentLoaded = true;
        saveButton.disabled = false;
        showEditMessage("");

    } catch (error) {
        showEditMessage(error.message);
    }
}

editForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!studentLoaded) return;

    const marks = [];
    const subjects = new Set();

    for (const row of editMarks.querySelectorAll(".student-mark-row")) {

        const subject = row.querySelector(".subject-name").value.trim();
        const rawScore = row.querySelector(".subject-score").value;
        const score = Number(rawScore);

        if (!subject || rawScore === "" ||
            !Number.isFinite(score) || score < 0 || score > 100) {
            showEditMessage("Enter valid subjects and marks between 0 and 100.");
            return;
        }

        if (subjects.has(subject.toLowerCase())) {
            showEditMessage("Duplicate subjects are not allowed.");
            return;
        }

        subjects.add(subject.toLowerCase());
        marks.push({ subject, score });
    }

    const payload = {
        department: document.getElementById("department").value,
        semester: Number(document.getElementById("semester").value),
        section: document.getElementById("section").value,
        academicYear: document.getElementById("academicYear").value,
        name: document.getElementById("studentName").value.trim(),
        rollNumber: document.getElementById("rollNumber").value.trim().toUpperCase(),
        email: document.getElementById("studentEmail").value.trim().toLowerCase(),
        enrolledAt: document.getElementById("enrolledAt").value,
        isActive: document.getElementById("studentStatus").value === "true",
        marks
    };

    if (!payload.name || !payload.rollNumber || !payload.email || !payload.enrolledAt) {
        showEditMessage("Complete all required fields.");
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving Changes...";

    try {

        await editApi("PUT", payload);

        showEditMessage("Student updated successfully!", true);

        setTimeout(() => {
            location.href = "/management/view-student.html?id=" +
                encodeURIComponent(studentId);
        }, 1500);

    } catch (error) {

        showEditMessage(error.message);
        saveButton.disabled = false;
        saveButton.textContent = "Save Changes";
    }
});

if (sessionStorage.getItem("token")) {
    loadEditStudent();
}


