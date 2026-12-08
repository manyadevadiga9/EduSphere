let analyticsStudents = [];

const analyticsMessage = document.getElementById("analyticsMessage");

async function analyticsApi(endpoint) {

    const response = await fetch(endpoint, {
        headers: {
            Authorization: "Bearer " + sessionStorage.getItem("token")
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        location.replace("/");
        throw new Error("Session expired.");
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load analytics.");
    }

    return result;
}

function setAnalyticsText(id, value) {
    document.getElementById(id).textContent = value;
}

function studentAverage(student) {
    return student.academicAverage ?? null;
}

async function loadAnalytics() {

    analyticsMessage.textContent =
        "Loading academic analytics...";

    document.getElementById("exportCSV").disabled = true;
    document.getElementById("exportPDF").disabled = true;

    try {

        const result = await analyticsApi(
            "/api/academic-performance"
        );

        analyticsStudents = result.data;

        renderAnalytics();

        analyticsMessage.textContent = "";

        document.getElementById("exportCSV").disabled = false;
        document.getElementById("exportPDF").disabled = false;

    } catch (error) {

        analyticsMessage.textContent = error.message;
    }
}

function renderAnalytics() {

    const students = analyticsStudents;

    const allMarks = students.flatMap(
        student => student.evaluatedMarks || []
    );

    const overallAverage = allMarks.length
        ? allMarks.reduce(
            (sum, mark) => sum + Number(mark.score), 0
        ) / allMarks.length
        : null;

    const ranked = students
        .map(student => ({
            ...student,
            average: studentAverage(student)
        }))
        .filter(student => student.average !== null)
        .sort((a, b) => b.average - a.average);

    const subjects = new Map();

    allMarks.forEach(mark => {

        const name = mark.subjectCode + " - " + mark.subject;

        if (!subjects.has(name)) {
            subjects.set(name, []);
        }

        subjects.get(name).push(Number(mark.score));
    });

    setAnalyticsText("analyticsTotal", students.length);

    setAnalyticsText(
        "analyticsAverage",
        overallAverage === null
            ? "N/A"
            : overallAverage.toFixed(1) + "%"
    );

    setAnalyticsText(
        "analyticsHighest",
        ranked.length
            ? ranked[0].average.toFixed(1) + "%"
            : "N/A"
    );

    setAnalyticsText("analyticsSubjects", subjects.size);

    renderSubjectChart(subjects);

    renderEnrollment(
        students.filter(student => student.isActive).length,
        students.filter(student => !student.isActive).length
    );

    renderDistribution(ranked);
    renderRankings(ranked);
}

function createAnalyticsBar(container, label, value, max, display) {

    const row = document.createElement("div");
    row.className = "analytics-bar-row";

    const heading = document.createElement("div");
    heading.className = "analytics-bar-label";

    const name = document.createElement("span");
    name.textContent = label;

    const score = document.createElement("strong");
    score.textContent = display;

    const bar = document.createElement("progress");
    bar.max = Math.max(1, max);
    bar.value = value;
    bar.setAttribute("aria-label", label);

    heading.append(name, score);
    row.append(heading, bar);
    container.appendChild(row);
}

function renderSubjectChart(subjects) {

    const chart = document.getElementById("subjectChart");

    chart.replaceChildren();

    if (!subjects.size) {
        chart.textContent = "No subject marks available.";
        return;
    }

    [...subjects.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .forEach(([subject, scores]) => {

            const average = scores.reduce(
                (sum, score) => sum + score, 0
            ) / scores.length;

            createAnalyticsBar(
                chart,
                subject,
                average,
                100,
                average.toFixed(1) + "%"
            );
        });
}

function renderEnrollment(active, inactive) {

    const total = active + inactive;

    setAnalyticsText("activeCount", active);
    setAnalyticsText("inactiveCount", inactive);

    const container = document.getElementById("enrollmentDonut");

    const percentage = total ? active / total * 100 : 0;
    const circumference = 2 * Math.PI * 44;
    const activeLength = circumference * percentage / 100;

    container.innerHTML = `
        <svg viewBox="0 0 120 120"
             role="img"
             aria-label="Student enrollment distribution">

            <circle cx="60" cy="60" r="44"
                stroke="${total ? "#fb7185" : "#34465e"}"
                stroke-width="15" fill="none"/>

            <circle cx="60" cy="60" r="44"
                stroke="#34d399"
                stroke-width="15"
                fill="none"
                stroke-dasharray="${activeLength} ${circumference}"
                transform="rotate(-90 60 60)"/>

            <text x="60" y="59"
                text-anchor="middle"
                fill="currentColor"
                font-size="24"
                font-weight="bold">${total}</text>

            <text x="60" y="75"
                text-anchor="middle"
                font-size="9"
                fill="currentColor">Students</text>

        </svg>
    `;
}

function renderDistribution(ranked) {

    const chart = document.getElementById("marksDistribution");

    chart.replaceChildren();

    const groups = [
        ["90 - 100", 90, 101],
        ["75 - Below 90", 75, 90],
        ["60 - Below 75", 60, 75],
        ["40 - Below 60", 40, 60],
        ["Below 40", 0, 40]
    ];

    groups.forEach(([label, min, max]) => {

        const count = ranked.filter(
            student =>
                student.average >= min &&
                student.average < max
        ).length;

        createAnalyticsBar(
            chart,
            label,
            count,
            ranked.length,
            count + " students"
        );
    });
}

function renderRankings(ranked) {

    const tbody = document.getElementById("topStudents");

    tbody.replaceChildren();

    if (!ranked.length) {

        const cell = tbody.insertRow().insertCell();

        cell.colSpan = 5;
        cell.textContent = "No academic marks available.";

        return;
    }

    ranked.slice(0, 5).forEach((student, index) => {

        const row = tbody.insertRow();

        const rankCell = row.insertCell();

        const badge = document.createElement("span");

        badge.className = "rank-badge" +
            (index === 0 ? " first" : "");

        badge.textContent = index + 1;

        rankCell.appendChild(badge);

        row.insertCell().textContent = student.name;
        row.insertCell().textContent = student.rollNumber;

        row.insertCell().textContent =
            (student.evaluatedMarks || []).length;

        row.insertCell().textContent =
            student.average.toFixed(1) + "%";
    });
}

// EXCEL EXPORT

document.getElementById("exportCSV")
    .addEventListener("click", async () => {

    const button = document.getElementById("exportCSV");
    button.disabled = true;

    try {

        const workbook = new ExcelJS.Workbook();

        workbook.creator = "EduSphere";
        workbook.created = new Date();

        const sheet = workbook.addWorksheet("Student Report");

        sheet.views = [{
            state: "frozen",
            ySplit: 5,
            showGridLines: false
        }];

        sheet.columns = [
            { width: 10 },
            { width: 30 },
            { width: 20 },
            { width: 38 },
            { width: 22 },
            { width: 18 },
            { width: 18 },
            { width: 20 }
        ];

        // COLLEGE BRANDING

        sheet.mergeCells("A1:H1");
        sheet.getCell("A1").value =
            "ATRIA INSTITUTE OF TECHNOLOGY";

        sheet.getCell("A1").font = {
            size: 20,
            bold: true,
            color: { argb: "FFFFFFFF" }
        };

        sheet.getCell("A1").fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF0F2038" }
        };

        sheet.getCell("A1").alignment = {
            horizontal: "center",
            vertical: "middle"
        };

        sheet.getRow(1).height = 42;

        sheet.mergeCells("A2:H2");
        sheet.getCell("A2").value =
            "EduSphere | Academic Student Report";

        sheet.getCell("A2").font = {
            size: 15,
            bold: true,
            color: { argb: "FFFFFFFF" }
        };

        sheet.getCell("A2").fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF163B65" }
        };

        sheet.getCell("A2").alignment = {
            horizontal: "center",
            vertical: "middle"
        };

        sheet.getRow(2).height = 30;

        sheet.mergeCells("A3:H3");
        sheet.getCell("A3").value =
            "Generated on: " +
            new Date().toLocaleDateString("en-IN");

        sheet.getCell("A3").alignment = {
            horizontal: "center",
            vertical: "middle"
        };

        sheet.getCell("A3").font = {
            italic: true,
            color: { argb: "FF64748B" }
        };

        sheet.getRow(3).height = 25;

        // TABLE DATA

        const rows = analyticsStudents.map((student, index) => {

            const average = studentAverage(student);

            return [
                index + 1,
                student.name,
                student.rollNumber,
                student.email,
                student.enrolledAt
                    ? student.enrolledAt.slice(0, 10)
                    : "",
                student.isActive ? "Active" : "Inactive",
                (student.evaluatedMarks || []).length,
                average === null ? null : average / 100
            ];
        });

        sheet.addTable({
            name: "AcademicStudentTable",
            ref: "A5",
            headerRow: true,
            totalsRow: false,

            style: {
                theme: "TableStyleMedium2",
                showRowStripes: true
            },

            columns: [
                { name: "Sl. No.", filterButton: true },
                { name: "Student Name", filterButton: true },
                { name: "USN", filterButton: true },
                { name: "Email Address", filterButton: true },
                { name: "Enrollment Date", filterButton: true },
                { name: "Status", filterButton: true },
                { name: "Evaluated Subjects", filterButton: true },
                { name: "Average Marks", filterButton: true }
            ],

            rows: rows
        });

        // HEADER STYLING

        sheet.getRow(5).height = 32;

        sheet.getRow(5).eachCell(cell => {

            cell.font = {
                bold: true,
                color: { argb: "FFFFFFFF" },
                size: 11
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF1E4976" }
            };

            cell.alignment = {
                horizontal: "center",
                vertical: "middle",
                wrapText: true
            };
        });

        // STUDENT ROW STYLING

        rows.forEach((student, index) => {

            const row = sheet.getRow(index + 6);

            row.height = 28;

            row.eachCell({ includeEmpty: true }, cell => {

                cell.font = {
                    name: "Calibri",
                    size: 11,
                    color: { argb: "FF18334D" }
                };

                cell.alignment = {
                    vertical: "middle",
                    horizontal: "left"
                };

                cell.border = {
                    top: {
                        style: "thin",
                        color: { argb: "FFD5DFEA" }
                    },
                    bottom: {
                        style: "thin",
                        color: { argb: "FFD5DFEA" }
                    },
                    left: {
                        style: "thin",
                        color: { argb: "FFD5DFEA" }
                    },
                    right: {
                        style: "thin",
                        color: { argb: "FFD5DFEA" }
                    }
                };

                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: {
                        argb: index % 2 === 0
                            ? "FFFFFFFF"
                            : "FFEDF4FB"
                    }
                };
            });

            [1, 3, 5, 6, 7, 8].forEach(number => {

                row.getCell(number).alignment = {
                    horizontal: "center",
                    vertical: "middle"
                };
            });

            const status = row.getCell(6);
            const active = status.value === "Active";

            status.font = {
                bold: true,
                color: {
                    argb: active ? "FF15803D" : "FFB91C1C"
                }
            };

            status.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: {
                    argb: active ? "FFDCFCE7" : "FFFEE2E2"
                }
            };

            row.getCell(8).numFmt = "0.00%";
        });

        // REPORT SUMMARY

        const summaryRow = rows.length + 7;

        sheet.mergeCells(`A${summaryRow}:D${summaryRow}`);
        sheet.getCell(`A${summaryRow}`).value =
            "Total Students: " + analyticsStudents.length;

        const allMarks = analyticsStudents.flatMap(
            student => student.evaluatedMarks || []
        );

        const average = allMarks.length
            ? allMarks.reduce(
                (sum, mark) => sum + Number(mark.score), 0
              ) / allMarks.length
            : null;

        sheet.mergeCells(`E${summaryRow}:H${summaryRow}`);

        sheet.getCell(`E${summaryRow}`).value =
            "Overall Average: " +
            (average === null
                ? "N/A"
                : average.toFixed(2) + "%");

        sheet.getRow(summaryRow).height = 32;

        sheet.getRow(summaryRow).eachCell(cell => {

            cell.font = {
                bold: true,
                color: { argb: "FF103454" }
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FFDBEAFE" }
            };

            cell.alignment = {
                horizontal: "center",
                vertical: "middle"
            };
        });

        // PRINT SETTINGS

        sheet.pageSetup = {
            paperSize: 9,
            orientation: "landscape",
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
            printTitlesRow: "5:5"
        };

        // DOWNLOAD XLSX FILE

        const buffer = await workbook.xlsx.writeBuffer();

        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "EduSphere_Academic_Report.xlsx";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {

        analyticsMessage.textContent =
            "Excel export failed: " + error.message;

    } finally {

        button.disabled = false;
    }
});

// PDF EXPORT

document.getElementById("exportPDF")
    .addEventListener("click", () => {

        window.print();
    });

if (sessionStorage.getItem("token")) {
    loadAnalytics();
}



