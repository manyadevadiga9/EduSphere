(() => {

    const workspace =
        document.getElementById("academicWorkspace");

    const message =
        document.getElementById("academicMessage");

    const marksPage =
        location.pathname.endsWith("/marks.html");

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

    function renderStats(stats) {

        const grid = element(
            "div", undefined,
            "stats-grid student-dashboard-stats"
        );

        const items = [
            ["Total Subjects", stats.totalSubjects],
            ["Evaluated", stats.evaluatedSubjects],
            ["Average Marks",
                stats.averageMarks == null
                    ? "N/A"
                    : stats.averageMarks.toFixed(1) + "%"],
            ["Pending", stats.pendingSubjects]
        ];

        items.forEach(([label, value]) => {

            const card = element(
                "article", undefined, "stat-card"
            );

            card.append(
                element("p", label),
                element("h2", value)
            );

            grid.appendChild(card);
        });

        workspace.appendChild(grid);
    }

    function renderSubjects(subjects) {

        const grid = element(
            "div", undefined, "student-subject-grid"
        );

        subjects.forEach(subject => {

            const card = element(
                "article", undefined,
                "student-subject-card"
            );

            card.append(
                element("span",
                    subject.subjectCode,
                    "student-subject-code"),

                element("h3", subject.subject),

                element("p",
                    "Faculty: " + subject.faculty),

                element("span",
                    subject.duplicateSubject
                        ? "Requires management review"
                        : "Enrolled",
                    subject.duplicateSubject
                        ? "student-mark-pending"
                        : "student-mark-evaluated")
            );

            grid.appendChild(card);
        });

        workspace.appendChild(grid);
    }

    function renderMarks(subjects) {

        const panel = element(
            "section", undefined, "dashboard-panel"
        );

        panel.append(
            element("h2", "Assessment Marks")
        );

        const wrapper = element(
            "div", undefined, "table-wrapper"
        );

        const table = element(
            "table", undefined,
            "student-directory-table"
        );

        const header = table.createTHead().insertRow();

        [
            "Subject",
            "IA 1 / 40",
            "IA 2 / 40",
            "Assignment / 20",
            "Total / 100",
            "Status"
        ].forEach(label => {

            header.appendChild(
                element("th", label)
            );
        });

        const body = table.createTBody();

        subjects.forEach(subject => {

            const row = body.insertRow();

            [
                subject.subjectCode + " - " + subject.subject,
                subject.ia1 ?? "--",
                subject.ia2 ?? "--",
                subject.assignment ?? "--",
                subject.score ?? "--"
            ].forEach(value => {

                row.insertCell().textContent = value;
            });

            const status = row.insertCell();

            status.textContent =
                subject.duplicateSubject
                    ? "Duplicate subject"
                    : subject.status;

            status.className =
                subject.score === null ||
                subject.duplicateSubject
                    ? "student-mark-pending"
                    : "student-mark-evaluated";
        });

        wrapper.appendChild(table);
        panel.appendChild(wrapper);
        workspace.appendChild(panel);
    }

    async function loadAcademicData() {

        message.textContent = "Loading academic records...";

        try {

            const result = await studentApi(
                marksPage ? "marks" : "subjects"
            );

            workspace.replaceChildren();

            const subjects = result.data || [];
            const stats = result.statistics;

            if (marksPage) {
                renderStats(stats);
            }

            if (!subjects.length) {

                message.textContent =
                    "No subjects have been allocated yet.";

                return;
            }

            if (marksPage) {
                renderMarks(subjects);
            } else {
                renderSubjects(subjects);
            }

            message.textContent =
                stats.conflictingSubjects
                    ? "Duplicate subject classrooms require management review."
                    : "";

        } catch (error) {

            workspace.replaceChildren();
            message.textContent = error.message;
        }
    }

    if (typeof window.studentApi === "function") {
        loadAcademicData();
    }

})();
