(() => {

    const workspace =
        document.getElementById("academicWorkspace");

    const message =
        document.getElementById("academicMessage");

    function create(tag, text, className) {

        const node = document.createElement(tag);

        if (text !== undefined)
            node.textContent = text;

        if (className)
            node.className = className;

        return node;
    }

    function format(value) {

        return value == null
            ? "N/A"
            : Number(value.toFixed(1));
    }

    function renderStats(stats) {

        const grid = create(
            "div", undefined,
            "stats-grid student-dashboard-stats"
        );

        const items = [
            ["Overall Average",
                stats.averageMarks == null
                    ? "N/A"
                    : format(stats.averageMarks) + "%"],

            ["Highest Marks",
                format(stats.highestMarks)],

            ["Lowest Marks",
                format(stats.lowestMarks)],

            ["Evaluated Subjects",
                stats.evaluatedSubjects + "/" +
                stats.totalSubjects]
        ];

        items.forEach(([label, value]) => {

            const card = create(
                "article", undefined, "stat-card"
            );

            card.append(
                create("p", label),
                create("h2", value)
            );

            grid.appendChild(card);
        });

        workspace.appendChild(grid);
    }

    function renderSubjectChart(subjects) {

        const panel = create(
            "section", undefined, "dashboard-panel"
        );

        panel.append(
            create("h2", "Subject-wise Performance"),
            create("p", "Total marks out of 100.")
        );

        const chart = create(
            "div", undefined,
            "student-column-chart"
        );

        subjects.forEach(subject => {

            const item = create(
                "div", undefined,
                "student-column-item"
            );

            const track = create(
                "div", undefined,
                "student-column-track"
            );

            const score = subject.score;

            if (
                typeof score === "number" &&
                !subject.duplicateSubject
            ) {

                const bar = document.createElement("progress");

                bar.max = 100;
                bar.value = score;

                bar.className = "student-vertical-progress";

                bar.setAttribute(
                    "aria-label",
                    subject.subject
                );

                track.appendChild(bar);

                item.append(
                    create("strong", score + "/100"),
                    track
                );

            } else {

                item.append(
                    create("strong",
                        subject.duplicateSubject
                            ? "Conflict"
                            : "Pending",
                        "student-mark-pending"),
                    track
                );
            }

            item.append(
                create("span", subject.subjectCode)
            );

            chart.appendChild(item);
        });

        if (!subjects.length) {

            panel.append(
                create("p", "No subjects allocated yet.")
            );

        } else {

            panel.appendChild(chart);
        }

        workspace.appendChild(panel);
    }

    function renderAssessments(subjects) {

        const panel = create(
            "section", undefined, "dashboard-panel"
        );

        panel.append(
            create("h2", "Assessment-wise Performance"),
            create("p",
                "Average of available marks for each assessment.")
        );

        const assessments = [
            ["IA 1", "ia1", 40],
            ["IA 2", "ia2", 40],
            ["Assignment", "assignment", 20]
        ];

        assessments.forEach(([label, field, max]) => {

            const values = subjects
                .filter(subject => !subject.duplicateSubject)
                .map(subject => subject[field])
                .filter(value =>
                    typeof value === "number" &&
                    Number.isFinite(value) &&
                    value >= 0 && value <= max
                );

            const average = values.length
                ? values.reduce((a,b) => a+b,0) / values.length
                : null;

            const row = create(
                "div", undefined,
                "student-performance-row"
            );

            const header = create(
                "div", undefined,
                "student-performance-label"
            );

            header.append(
                create("span", label),
                create("strong",
                    average == null
                        ? "Pending"
                        : format(average) + "/" + max)
            );

            row.appendChild(header);

            if (average !== null) {

                const bar = document.createElement("progress");

                bar.max = max;
                bar.value = average;

                bar.setAttribute("aria-label", label);

                row.appendChild(bar);
            }

            row.append(
                create("p",
                    values.length + " assessment(s) available")
            );

            panel.appendChild(row);
        });

        workspace.appendChild(panel);
    }

    function renderEvaluation(stats) {

        const panel = create(
            "section", undefined, "dashboard-panel"
        );

        panel.append(
            create("h2", "Evaluation Status")
        );

        const percentage = stats.totalSubjects
            ? stats.evaluatedSubjects /
              stats.totalSubjects * 100
            : 0;

        const row = create(
            "div", undefined,
            "student-performance-row"
        );

        const bar = document.createElement("progress");

        bar.max = 100;
        bar.value = percentage;

        bar.setAttribute(
            "aria-label", "Subject evaluation progress"
        );

        row.append(
            create("h2",
                stats.totalSubjects
                    ? format(percentage) + "%"
                    : "N/A"),
            bar,
            create("p",
                "Evaluated: " + stats.evaluatedSubjects),
            create("p",
                "Pending: " + stats.pendingSubjects),
            create("p",
                "Conflicting: " + stats.conflictingSubjects)
        );

        panel.appendChild(row);
        workspace.appendChild(panel);
    }

    async function loadPerformance() {

        message.textContent =
            "Loading academic performance...";

        try {

            const result =
                await studentApi("dashboard");

            const { subjects, statistics } = result.data;

            workspace.replaceChildren();

            renderStats(statistics);
            renderSubjectChart(subjects);
            renderAssessments(subjects);
            renderEvaluation(statistics);

            message.textContent =
                statistics.conflictingSubjects
                    ? "Duplicate subjects require management review."
                    : "";

        } catch (error) {

            workspace.replaceChildren();
            message.textContent = error.message;
        }
    }

    if (typeof window.studentApi === "function") {
        loadPerformance();
    }

})();
