(() => {

    const message =
        document.getElementById("studentDashboardMessage");

    const workspace =
        document.getElementById("studentDashboardWorkspace");

    function setText(id, value) {
        document.getElementById(id).textContent = value;
    }

    function showNotice(title, description) {

        setText("accountNoticeTitle", title);
        setText("accountNoticeText", description);

        document.getElementById("studentAccountNotice")
            .hidden = false;

        workspace.hidden = true;
    }

    function renderPerformance(subjects) {

        const chart =
            document.getElementById("studentPerformanceChart");

        chart.replaceChildren();

        const evaluated = subjects.filter(subject =>
            typeof subject.score === "number" &&
            !subject.duplicateSubject
        );

        if (!evaluated.length) {

            chart.textContent =
                "No evaluated subject marks available yet.";

            return;
        }

        evaluated.forEach(subject => {

            const row = document.createElement("div");
            row.className = "student-performance-row";

            const label = document.createElement("div");
            label.className = "student-performance-label";

            const name = document.createElement("span");

            name.textContent =
                subject.subjectCode + " - " + subject.subject;

            const score = document.createElement("strong");

            score.textContent = subject.score + "/100";

            const progress = document.createElement("progress");

            progress.max = 100;
            progress.value = subject.score;

            progress.setAttribute(
                "aria-label", subject.subject
            );

            label.append(name, score);
            row.append(label, progress);
            chart.appendChild(row);
        });
    }

    function renderMarks(subjects) {

        const table =
            document.getElementById("studentRecentMarks");

        table.replaceChildren();

        if (!subjects.length) {

            const cell = table.insertRow().insertCell();

            cell.colSpan = 6;

            cell.textContent =
                "No subjects allocated yet.";

            return;
        }

        subjects.slice(0, 5).forEach(subject => {

            const row = table.insertRow();

            [
                subject.subject,
                subject.ia1 ?? "--",
                subject.ia2 ?? "--",
                subject.assignment ?? "--",
                subject.score ?? "--"
            ].forEach(value => {
                row.insertCell().textContent = value;
            });

            const status = row.insertCell();

            status.textContent = subject.duplicateSubject
                ? "Duplicate subject"
                : subject.status;

            status.className =
                subject.duplicateSubject || subject.score === null
                    ? "student-mark-pending"
                    : "student-mark-evaluated";
        });
    }

    async function loadDashboard() {

        message.textContent = "Loading your academic dashboard...";

        try {

            const accountResult = await studentApi("account");
            const account = accountResult.data;

            setText("studentWelcome", "Welcome, " + account.name);

            if (account.approvalStatus === "rejected") {

                showNotice(
                    "Account Not Approved",
                    "Please contact management regarding your account."
                );

                message.textContent = "";
                return;
            }

            if (
                account.approvalStatus !== "approved" ||
                !account.isLinked
            ) {

                showNotice(
                    "Account Approval Pending",
                    "Your account is awaiting verification by management. Academic records will appear after approval."
                );

                message.textContent = "";
                return;
            }

            const result = await studentApi("dashboard");

            const { profile, subjects, statistics } = result.data;

            setText("studentWelcome", "Welcome, " + profile.name);

            setText(
                "studentAcademicInfo",
                [
                    profile.rollNumber,
                    profile.department,
                    profile.semester
                        ? "Semester " + profile.semester : "",
                    profile.section
                        ? "Section " + profile.section : "",
                    profile.academicYear
                ].filter(Boolean).join(" | ")
            );

            setText(
                "enrolledSubjects",
                statistics.totalSubjects
            );

            setText(
                "studentOverallAverage",
                statistics.averageMarks === null
                    ? "N/A"
                    : statistics.averageMarks.toFixed(1) + "%"
            );

            setText(
                "studentHighestMarks",
                statistics.highestMarks ?? "N/A"
            );

            setText(
                "studentPendingSubjects",
                statistics.pendingSubjects
            );

            renderPerformance(subjects);
            renderMarks(subjects);

            workspace.hidden = false;

            message.textContent =
                statistics.conflictingSubjects
                    ? "Duplicate subject classrooms require management review. They are excluded from your average."
                    : "";

        } catch (error) {

            workspace.hidden = true;
            message.textContent = error.message;
        }
    }

    if (typeof window.studentApi === "function") {
        loadDashboard();
    }

})();
