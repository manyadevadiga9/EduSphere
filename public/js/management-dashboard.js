async function managementFetch(endpoint) {
    const accessToken = sessionStorage.getItem("token");

    const response = await fetch(endpoint, {
        headers: {
            Authorization: "Bearer " + accessToken
        }
    });

    if (response.status === 401) {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("user");
        window.location.replace("/");
        throw new Error("Session expired");
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load data");
    }

    return result;
}

async function loadAllStudents() {

    const result = await managementFetch(
        "/api/academic-performance"
    );

    return result.data;
}

function renderEnrollmentChart(active, inactive) {
    const chart = document.getElementById("enrollmentChart");
    chart.replaceChildren();

    const total = active + inactive;

    const categories = [
        ["Active Students", active, "active-bar"],
        ["Inactive Students", inactive, "inactive-bar"]
    ];

    categories.forEach(([label, count, className]) => {
        const percentage = total ? (count / total) * 100 : 0;

        const row = document.createElement("div");
        row.className = "enrollment-row";

        const title = document.createElement("div");
        title.className = "enrollment-label";
        title.textContent = label + " : " + count;

        const track = document.createElement("progress");
        track.max = 100;
        track.value = percentage;
        track.className = className;
        track.setAttribute("aria-label", label);

        row.append(title, track);
        chart.appendChild(row);
    });
}

function renderRecentStudents(students) {
    const tbody = document.getElementById("recentStudents");
    tbody.replaceChildren();

    if (!students.length) {
        const row = tbody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 4;
        cell.textContent = "No student records available.";
        return;
    }

    students.slice(0, 5).forEach(student => {
        const row = tbody.insertRow();

        [
            student.name,
            student.rollNumber,
            student.email,
            student.isActive ? "Active" : "Inactive"
        ].forEach((value, index) => {
            const cell = row.insertCell();
            cell.textContent = value || "-";

            if (index === 0) {
                const avatar = document.createElement("span");
                avatar.className = "student-initials";
                avatar.textContent = (student.name || "?")
                    .trim().split(/\s+/).slice(0, 2)
                    .map(word => word.charAt(0))
                    .join("").toUpperCase();

                cell.prepend(avatar);
            }

            if (index === 3) {
                const badge = document.createElement("span");
                badge.className = "student-status " +
                    (student.isActive ? "active" : "inactive");

                badge.textContent = student.isActive
                    ? "Active" : "Inactive";

                cell.replaceChildren(badge);
            }
        });
    });
}

async function loadDashboard() {
    const message = document.getElementById("dashboardMessage");

    try {
        const [students, accounts] = await Promise.all([
            loadAllStudents(),
            managementFetch("/api/accounts")
        ]);

        const total = students.length;
        const active = students.filter(s => s.isActive).length;
        const inactive = total - active;

        const marks = students.flatMap(s => s.evaluatedMarks || []);
        const average = marks.length
            ? marks.reduce((sum, mark) => sum + Number(mark.score), 0)
              / marks.length
            : null;

        const pending = accounts.data.filter(
            account => !account.studentId && account.approvalStatus !== "rejected"
        ).length;

        document.getElementById("totalStudents").textContent = total;
        document.getElementById("activeStudents").textContent = active;
        document.getElementById("averageMarks").textContent =
            average === null ? "N/A" : average.toFixed(1) + "%";

        document.getElementById("pendingAccounts").textContent = pending;

        renderEnrollmentChart(active, inactive);
        renderRecentStudents(students);

        message.textContent = "";

    } catch (error) {
        message.textContent = error.message;
    }
}

document.getElementById("dashboardDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

if (sessionStorage.getItem("token")) {
    loadDashboard();
}


const welcomeName = document.getElementById("welcomeName");
const loggedInUser = JSON.parse(sessionStorage.getItem("user") || "null");

if (welcomeName && loggedInUser) {
    welcomeName.textContent = "Welcome, " + loggedInUser.name;
}


