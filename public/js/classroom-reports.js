(() => {

    const classroomId =
        new URLSearchParams(location.search).get("id");

    const message =
        document.getElementById("classroomReportMessage");

    const excelButton =
        document.getElementById("downloadClassExcel");

    const pdfButton =
        document.getElementById("downloadClassPDF");

    let busy = false;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    async function api(path) {

        const response = await fetch(path, {
            headers: {
                Authorization: "Bearer " +
                    sessionStorage.getItem("token")
            },
            cache: "no-store"
        });

        if (response.status === 401) {
            sessionStorage.clear();
            location.replace("/");
            throw new Error("Session expired.");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load report.");
        }

        return result.data;
    }

    async function getReportData() {

        if (!classroomId ||
            !/^[a-f0-9]{24}$/i.test(classroomId)) {
            throw new Error("Invalid classroom ID.");
        }

        const thresholdInput =
            document.getElementById("passingMarks");

        const threshold = Number(thresholdInput.value);

        if (
            thresholdInput.value === "" ||
            !Number.isFinite(threshold) ||
            threshold < 0 ||
            threshold > 100
        ) {
            throw new Error("Set valid passing marks in Analytics.");
        }

        const [classroom, students] = await Promise.all([
            api("/api/classrooms/" + classroomId),
            api("/api/subject-marks/" + classroomId)
        ]);

        const entered = students.filter(
            student => typeof student.score === "number"
        );

        const passed = entered.filter(
            student => student.score >= threshold
        ).length;

        const failed = entered.length - passed;

        const average = entered.length
            ? entered.reduce((sum, student) =>
                sum + student.ia1 ?? null,
                student.ia2 ?? null,
                student.assignment ?? null,
                student.score, 0) / entered.length
            : null;

        const faculty = JSON.parse(
            sessionStorage.getItem("user") || "{}"
        );

        return {
            classroom,
            students,
            threshold,
            faculty: faculty.name || "Faculty",
            total: students.length,
            passed,
            failed,
            pending: students.length - entered.length,
            average,
            passRate: entered.length
                ? passed / entered.length * 100
                : null
        };
    }

    function studentResult(student, threshold) {
        if (typeof student.score !== "number") return "Pending";

        if ([student.ia1, student.ia2, student.assignment]
            .some(value => value == null)) {
            return "Legacy total";
        }

        return student.score >= threshold
            ? "Pass"
            : "Fail";
    }

    function formattedPercent(value) {
        return value === null
            ? "N/A"
            : value.toFixed(2) + "%";
    }

    // EXCEL REPORT
    async function exportExcel(data) {

        const workbook = new ExcelJS.Workbook();

        workbook.creator = "EduSphere";
        workbook.created = new Date();

        const sheet = workbook.addWorksheet("Classroom Report");

        sheet.columns = [
    { width: 10 },
    { width: 32 },
    { width: 22 },
    { width: 14 },
    { width: 14 },
    { width: 20 },
    { width: 16 },
    { width: 18 }
];

        sheet.mergeCells("A1:H1");
        sheet.getCell("A1").value =
            "ATRIA INSTITUTE OF TECHNOLOGY";

        sheet.mergeCells("A2:H2");
        sheet.getCell("A2").value =
            "EDUSPHERE - CLASSROOM ACADEMIC REPORT";

        sheet.mergeCells("A3:H3");
        sheet.getCell("A3").value =
            data.classroom.subjectName + " (" +
            data.classroom.subjectCode + ")";

        sheet.mergeCells("A4:H4");
        sheet.getCell("A4").value =
            data.classroom.department +
            " | Semester " + data.classroom.semester +
            " | Section " + data.classroom.section;

        sheet.mergeCells("A5:H5");
        sheet.getCell("A5").value =
            "Faculty: " + data.faculty;

        for (let i = 1; i <= 5; i++) {

            const cell = sheet.getCell("A" + i);

            cell.font = {
                bold: true,
                size: i === 1 ? 16 : 12,
                color: { argb: "FFFFFFFF" }
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF163B65" }
            };

            cell.alignment = {
                horizontal: "center",
                vertical: "middle"
            };

            sheet.getRow(i).height = 26;
        }

        sheet.addRow([]);

        const header = sheet.addRow([
            "Sl. No.",
            "Student Name",
            "USN",
            "IA 1 / 40",
            "IA 2 / 40",
            "Assignment / 20",
            "Total / 100",
            "Result"
        ]);

        header.eachCell(cell => {
            cell.font = {
                bold: true,
                color: { argb: "FFFFFFFF" }
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF2563EB" }
            };
        });

        header.height = 25;

        data.students.forEach((student, index) => {

            const result = studentResult(
                student, data.threshold
            );

            const row = sheet.addRow([
                index + 1,
                student.name,
                student.rollNumber,
                student.ia1 ?? null,
                student.ia2 ?? null,
                student.assignment ?? null,
                student.score,
                result
            ]);

            row.height = 22;

            row.eachCell({ includeEmpty: true }, cell => {
                cell.border = {
                    bottom: {
                        style: "thin",
                        color: { argb: "FFD1D5DB" }
                    }
                };
            });

            if (index % 2 === 0) {
                row.eachCell({ includeEmpty: true }, cell => {
                    cell.fill = {
                        type: "pattern",
                        pattern: "solid",
                        fgColor: { argb: "FFF1F5F9" }
                    };
                });
            }

            row.getCell(8).font = {
                bold: true,
                color: {
                    argb: result === "Pass"
                        ? "FF166534"
                        : result === "Fail"
                            ? "FFB91C1C"
                            : "FFB45309"
                }
            };
        });

        sheet.addRow([]);
        sheet.addRow(["", "PERFORMANCE SUMMARY"]);
        sheet.addRow(["", "Total Students", data.total]);
        sheet.addRow(["", "Passed", data.passed]);
        sheet.addRow(["", "Failed", data.failed]);
        sheet.addRow(["", "Pending", data.pending]);
        sheet.addRow(["", "Passing Marks", data.threshold]);
        sheet.addRow(["", "Class Average", formattedPercent(data.average)]);
        sheet.addRow(["", "Pass Percentage", formattedPercent(data.passRate)]);
        sheet.addRow(["", "Generated On", new Date().toLocaleDateString("en-IN")]);

        sheet.views = [{
            state: "frozen",
            ySplit: 7
        }];

        sheet.pageSetup = {
            paperSize: 9,
            orientation: "landscape",
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0
        };

        const buffer = await workbook.xlsx.writeBuffer();

        const url = URL.createObjectURL(
            new Blob([buffer], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            })
        );

        const link = document.createElement("a");

        link.href = url;

        link.download = (
            data.classroom.subjectCode + "_" +
            data.classroom.department +
            data.classroom.semester +
            data.classroom.section +
            "_Report.xlsx"
        ).replace(/[^a-zA-Z0-9_.-]/g, "_");

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // PRINTABLE PDF REPORT
    function exportPDF(data) {

        document.getElementById("printClassroomReport")
            ?.remove();

        const report = document.createElement("section");
        report.id = "printClassroomReport";

        function addText(tag, text) {
            const element = document.createElement(tag);
            element.textContent = text;
            report.appendChild(element);
        }

        addText("h1", "ATRIA INSTITUTE OF TECHNOLOGY");
        addText("h2", "CLASSROOM ACADEMIC REPORT");

        addText("p",
            "Subject: " + data.classroom.subjectName +
            " (" + data.classroom.subjectCode + ")"
        );

        addText("p",
            "Class: " + data.classroom.department +
            " | Semester " + data.classroom.semester +
            " | Section " + data.classroom.section
        );

        

        addText("p", "Faculty: " + data.faculty);

        addText("p",
            "Generated On: " +
            new Date().toLocaleDateString("en-IN")
        );

        addText("p",
            "Passing Marks: " + data.threshold + "/100"
        );

        const table = document.createElement("table");
        const thead = document.createElement("thead");
        const heading = document.createElement("tr");

        ["Sl. No.", "Student Name", "USN", "IA 1 / 40", "IA 2 / 40", "Assignment / 20", "Total / 100", "Result"]
            .forEach(text => {
                const th = document.createElement("th");
                th.textContent = text;
                heading.appendChild(th);
            });

        thead.appendChild(heading);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");

        data.students.forEach((student, index) => {

            const row = document.createElement("tr");

            [
                index + 1,
                student.name,
                student.rollNumber,
                student.ia1 ?? "--",
                student.ia2 ?? "--",
                student.assignment ?? "--",
                student.score ?? "--",
                studentResult(student, data.threshold)
            ].forEach(value => {
                const td = document.createElement("td");
                td.textContent = value;
                row.appendChild(td);
            });

            tbody.appendChild(row);
        });

        table.appendChild(tbody);
        report.appendChild(table);

        addText("h2", "PERFORMANCE SUMMARY");

        addText("p", "Total Students: " + data.total);
        addText("p", "Passed: " + data.passed);
        addText("p", "Failed: " + data.failed);
        addText("p", "Pending: " + data.pending);

        addText("p",
            "Class Average: " + formattedPercent(data.average)
        );

        addText("p",
            "Pass Percentage: " + formattedPercent(data.passRate)
        );

        addText("p",
            "Generated by EduSphere - Academic Management System"
        );

        document.body.appendChild(report);
        document.body.classList.add("classroom-printing");

        try {
            window.print();
        } finally {
            document.body.classList.remove("classroom-printing");
            report.remove();
        }
    }

    async function generateReport(format) {

        if (busy) return;

        busy = true;
        excelButton.disabled = true;
        pdfButton.disabled = true;

        showMessage("Preparing academic report...");

        try {
            const data = await getReportData();

            if (format === "excel") {
                await exportExcel(data);
                showMessage("Excel report generated successfully.", true);
            } else {
                exportPDF(data);
                showMessage("Print dialog closed.", true);
            }

        } catch (error) {
            showMessage(error.message);

        } finally {
            busy = false;
            excelButton.disabled = false;
            pdfButton.disabled = false;
        }
    }

    excelButton.addEventListener(
        "click", () => generateReport("excel")
    );

    pdfButton.addEventListener(
        "click", () => generateReport("pdf")
    );

})();


