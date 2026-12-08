(() => {

    const classroomId =
        new URLSearchParams(location.search).get("id");

    const thresholdInput =
        document.getElementById("passingMarks");

    const message =
        document.getElementById("analyticsMessage");

    const refreshButton =
        document.getElementById("refreshAnalytics");

    let students = [];
    let loaded = false;
    let loading = false;

    function setText(id, value) {
        document.getElementById(id).textContent = value;
    }

    function element(tag, text, className) {
        const item = document.createElement(tag);

        if (text !== undefined) item.textContent = text;
        if (className) item.className = className;

        return item;
    }

    function renderPerformance(id, records, emptyMessage) {

        const container = document.getElementById(id);
        container.replaceChildren();

        if (!records.length) {
            container.appendChild(element("p", emptyMessage));
            return;
        }

        records.forEach(student => {

            const row = element(
                "div", undefined, "performance-row"
            );

            const details = element(
                "div", undefined, "performance-name"
            );

            details.append(
                element("strong", student.name),
                element("p", student.rollNumber)
            );

            row.append(
                details,
                element(
                    "span",
                    student.score + "/100",
                    "performance-score"
                )
            );

            container.appendChild(row);
        });
    }

    function renderAssessmentAnalytics() {

        const assessments = [
            { field: "ia1", label: "IA 1", max: 40, color: "#60a5fa" },
            { field: "ia2", label: "IA 2", max: 40, color: "#a78bfa" },
            { field: "assignment", label: "Assignment", max: 20, color: "#34d399" }
        ];

        const comparison =
            document.getElementById("assessmentComparison");

        comparison.replaceChildren();

        assessments.forEach(item => {

            const scores = students
                .map(student => student[item.field])
                .filter(score =>
                    typeof score === "number" &&
                    Number.isFinite(score) &&
                    score >= 0 &&
                    score <= item.max
                );

            const average = scores.length
                ? scores.reduce((a, b) => a + b, 0) / scores.length
                : null;

            setText(
                item.field + "Average",
                average === null
                    ? "--"
                    : average.toFixed(1) + "/" + item.max
            );

            setText(
                item.field + "Progress",
                scores.length + " of " + students.length + " evaluated"
            );

            const percentage = average === null
                ? 0
                : average / item.max * 100;

            const row = element("div", undefined, "distribution-row");
            const label = element("div", undefined, "distribution-label");

            label.append(
                element("span", item.label),
                element(
                    "strong",
                    average === null ? "Pending" : percentage.toFixed(1) + "%"
                )
            );

            const track = element("div", undefined, "distribution-track");
            const fill = element("div", undefined, "distribution-fill");

            fill.style.width = percentage + "%";
            fill.style.background = item.color;

            track.appendChild(fill);
            row.append(label, track);
            comparison.appendChild(row);

        });
    }

    function renderAnalytics() {

        if (!loaded) return;
        renderAssessmentAnalytics();

        const threshold = Number(thresholdInput.value);

        if (
            thresholdInput.value === "" ||
            !Number.isFinite(threshold) ||
            threshold < 0 ||
            threshold > 100
        ) {
            message.textContent =
                "Passing marks must be between 0 and 100.";
            return;
        }

        const entered = students.filter(student =>
            typeof student.score === "number" &&
            Number.isFinite(student.score)
        );

        const scores = entered.map(student => student.score);

        const passed = entered.filter(
            student => student.score >= threshold
        );

        const failed = entered.filter(
            student => student.score < threshold
        );

        const pending = students.length - entered.length;

        const average = scores.length
            ? scores.reduce((sum, score) => sum + score, 0)
                / scores.length
            : null;

        const passRate = entered.length
            ? passed.length / entered.length * 100
            : null;

        setText(
            "analyticsAverage",
            average === null ? "--" : average.toFixed(1) + "%"
        );

        setText(
            "analyticsHighest",
            scores.length ? Math.max(...scores) : "--"
        );

        setText(
            "analyticsLowest",
            scores.length ? Math.min(...scores) : "--"
        );

        setText(
            "analyticsPassRate",
            passRate === null ? "--" : passRate.toFixed(1) + "%"
        );

        setText("passedStudents", passed.length);
        setText("failedStudents", failed.length);
        setText("pendingStudents", pending);

        setText(
            "donutPercentage",
            passRate === null ? "--" : passRate.toFixed(1) + "%"
        );

        const donut = document.getElementById("resultDonut");

        donut.style.background = passRate === null
            ? "#34465e"
            : "conic-gradient(#34d399 0% " +
                passRate + "%, #fb7185 " +
                passRate + "% 100%)";

        // MARKS DISTRIBUTION
        const ranges = [
            { label: "0 - below 40", min: 0, max: 40, color: "#fb7185" },
            { label: "40 - below 60", min: 40, max: 60, color: "#fbbf24" },
            { label: "60 - below 75", min: 60, max: 75, color: "#60a5fa" },
            { label: "75 - below 90", min: 75, max: 90, color: "#38bdf8" },
            { label: "90 - 100", min: 90, max: 101, color: "#34d399" }
        ];

        const distribution =
            document.getElementById("marksDistribution");

        distribution.replaceChildren();

        ranges.forEach(range => {

            const count = scores.filter(score =>
                score >= range.min && score < range.max
            ).length;

            const row = element(
                "div", undefined, "distribution-row"
            );

            const label = element(
                "div", undefined, "distribution-label"
            );

            label.append(
                element("span", range.label),
                element("strong", count)
            );

            const track = element(
                "div", undefined, "distribution-track"
            );

            const fill = element(
                "div", undefined, "distribution-fill"
            );

            fill.style.width = entered.length
                ? count / entered.length * 100 + "%"
                : "0%";

            fill.style.background = range.color;

            track.appendChild(fill);
            row.append(label, track);
            distribution.appendChild(row);
        });

        // TOP PERFORMERS
        const ranked = [...entered]
            .sort((a, b) => b.score - a.score);

        renderPerformance(
            "topPerformers",
            ranked.slice(0, 5),
            "No evaluated students yet."
        );

        renderPerformance(
            "improvementStudents",
            [...failed].sort((a, b) => a.score - b.score),
            "No evaluated students below the passing threshold."
        );

        message.textContent = entered.length
            ? ""
            : "No saved marks available for analysis.";
    }

    async function loadAnalytics() {

        if (loading) return;

        if (!classroomId ||
            !/^[a-f0-9]{24}$/i.test(classroomId)) {
            message.textContent = "Invalid classroom ID.";
            return;
        }

        loading = true;
        refreshButton.disabled = true;
        message.textContent = "Loading saved marks...";

        try {

            const response = await fetch(
                "/api/subject-marks/" +
                    encodeURIComponent(classroomId),
                {
                    headers: {
                        Authorization: "Bearer " +
                            sessionStorage.getItem("token")
                    },
                    cache: "no-store"
                }
            );

            if (response.status === 401) {
                sessionStorage.clear();
                location.replace("/");
                return;
            }

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to load analytics."
                );
            }

            students = result.data || [];
            loaded = true;
            renderAnalytics();

        } catch (error) {

            loaded = false;
            students = [];
            renderAssessmentAnalytics();

            [
                "analyticsAverage",
                "analyticsHighest",
                "analyticsLowest",
                "analyticsPassRate",
                "donutPercentage",
                "passedStudents",
                "failedStudents",
                "pendingStudents"
            ].forEach(id => setText(id, "--"));

            [
                "marksDistribution",
                "topPerformers",
                "improvementStudents"
            ].forEach(id =>
                document.getElementById(id).replaceChildren()
            );

            document.getElementById("resultDonut")
                .style.background = "#34465e";

            message.textContent = error.message;

        } finally {
            loading = false;
            refreshButton.disabled = false;
        }
    }

    thresholdInput.addEventListener("input", renderAnalytics);

    refreshButton.addEventListener("click", loadAnalytics);

    document.querySelector('[data-panel="analyticsPanel"]')
        .addEventListener("click", loadAnalytics);

})();

