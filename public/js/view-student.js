async function loadStudentProfile() {

    const message = document.getElementById("viewMessage");
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id || !/^[a-f0-9]{24}$/i.test(id)) {
        message.textContent = "Invalid student ID.";
        return;
    }

    message.textContent = "Loading student information...";

    try {
        const response = await fetch("/api/academic-performance/" + id, {
            headers: {
                Authorization: "Bearer " + sessionStorage.getItem("token")
            }
        });

        if (response.status === 401) {
            sessionStorage.clear();
            window.location.replace("/");
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Student not found.");
        }

        const student = result.data;

        function setText(id, value) {
            document.getElementById(id).textContent = value;
        }

        setText("viewName", student.name);
        setText("viewUSN", student.rollNumber);
        setText("detailName", student.name);
        setText("detailUSN", student.rollNumber);
        setText("detailEmail", student.email);

        setText("detailEnrollment",
            student.enrolledAt
                ? new Date(student.enrolledAt).toLocaleDateString("en-IN")
                : "Not available"
        );

        setText("studentAvatar",
            student.name.trim().split(/\s+/).slice(0,2)
                .map(word => word.charAt(0))
                .join("").toUpperCase()
        );

        const status = document.getElementById("viewStatus");

        status.textContent = student.isActive ? "Active" : "Inactive";

        status.className = "student-status " +
            (student.isActive ? "active" : "inactive");

        document.getElementById("editStudentLink").href =
            "/management/edit-student.html?id=" + encodeURIComponent(id);

        const marks = student.assessments || [];
        const scores = (student.evaluatedMarks || []).map(mark => mark.score);

        const average = scores.length
            ? scores.reduce((sum, score) => sum + score, 0) / scores.length
            : null;

        setText("subjectCount", student.totalSubjects || 0);

        setText("studentAverage",
            average === null ? "N/A" : average.toFixed(1) + "%"
        );

        setText("highestMarks",
            scores.length ? Math.max(...scores) : "N/A"
        );

        setText("lowestMarks",
            scores.length ? Math.min(...scores) : "N/A"
        );

        const performance = document.getElementById("subjectPerformance");
        performance.replaceChildren();

        if (!marks.length) {
            performance.textContent = "No academic marks recorded.";
        }

        marks.forEach(mark => {

            const row = document.createElement("div");
            row.className = "subject-performance-row";

            const label = document.createElement("div");
            label.className = "subject-performance-label";

            const subject = document.createElement("span");
            subject.textContent = mark.subject + " (" + mark.subjectCode + ")";

            const score = document.createElement("strong");
            score.textContent = mark.score === null ? "Pending" : mark.score + "/100";

            const progress = document.createElement("progress");
            progress.max = 100;
            progress.value = mark.score ?? 0;
            progress.setAttribute("aria-label", mark.subject);

            label.append(subject, score);
            const details = document.createElement("p");

details.className = "view-assessment-details";

details.textContent =
    "IA 1: " + (mark.ia1 ?? "--") + "/40 | " +
    "IA 2: " + (mark.ia2 ?? "--") + "/40 | " +
    "Assignment: " + (mark.assignment ?? "--") + "/20";

const status = document.createElement("p");

status.className = "view-assessment-details";

status.textContent = mark.duplicateSubject
    ? "Duplicate classroom - excluded from average"
    : mark.status;

progress.hidden = mark.score === null;

row.append(label, details, progress, status);
            performance.appendChild(row);
        });

        document.getElementById("studentDetails").hidden = false;
        message.textContent = "";

    } catch (error) {
        message.textContent = error.message;
    }
}

if (sessionStorage.getItem("token")) {
    loadStudentProfile();
}

