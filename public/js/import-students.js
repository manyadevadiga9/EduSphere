(() => {
    const fileInput = document.getElementById("excelFile");
    const uploadZone = document.getElementById("uploadZone");
    const previewButton = document.getElementById("previewStudents");
    const confirmButton = document.getElementById("confirmImport");
    const message = document.getElementById("importMessage");

    let selectedFile = null;
    let students = [];
    let previewAcademic = null;
    let busy = false;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    function academicDetails() {
        return {
            department: document.getElementById("importDepartment").value,
            semester: Number(document.getElementById("importSemester").value),
            section: document.getElementById("importSection").value,
            academicYear: document.getElementById("importYear").value
        };
    }

    function resetPreview() {
        students = [];
        previewAcademic = null;
        document.getElementById("previewPanel").hidden = true;
        document.getElementById("importResult").hidden = true;
        confirmButton.disabled = true;
    }

    function selectFile(file) {
        if (busy) return;

        resetPreview();
        selectedFile = null;
        previewButton.disabled = true;

        document.getElementById("selectedFileName").textContent =
            "No file selected";

        if (!file) return;

        if (!file.name.toLowerCase().endsWith(".xlsx")) {
            showMessage("Please select a valid .xlsx Excel file.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            showMessage("Excel file must be smaller than 2 MB.");
            return;
        }

        selectedFile = file;

        document.getElementById("selectedFileName").textContent =
            file.name;

        previewButton.disabled = false;
        showMessage("Excel file selected successfully.", true);
    }

    document.getElementById("browseExcel")
        .addEventListener("click", () => {
            if (!busy) fileInput.click();
        });

    fileInput.addEventListener("change", () => {
        selectFile(fileInput.files[0]);
        fileInput.value = "";
    });

    uploadZone.addEventListener("dragover", event => {
        event.preventDefault();
        uploadZone.classList.add("dragging");
    });

    uploadZone.addEventListener("dragleave", () => {
        uploadZone.classList.remove("dragging");
    });

    uploadZone.addEventListener("drop", event => {
        event.preventDefault();
        uploadZone.classList.remove("dragging");
        selectFile(event.dataTransfer.files[0]);
    });

    ["importDepartment", "importSemester",
     "importSection", "importYear"].forEach(id => {
        document.getElementById(id)
            .addEventListener("change", resetPreview);
    });

    // DOWNLOAD EXCEL TEMPLATE
    document.getElementById("downloadTemplate")
        .addEventListener("click", async () => {
            try {
                const workbook = new ExcelJS.Workbook();
                const sheet = workbook.addWorksheet("Students");

                sheet.columns = [
                    { header: "Name", key: "name", width: 32 },
                    { header: "USN", key: "usn", width: 22 },
                    { header: "Email", key: "email", width: 40 }
                ];

                sheet.getRow(1).font = {
                    bold: true,
                    color: { argb: "FFFFFFFF" }
                };

                sheet.getRow(1).fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: "FF163B65" }
                };

                sheet.getRow(1).height = 25;
                sheet.views = [{ state: "frozen", ySplit: 1 }];

                const buffer = await workbook.xlsx.writeBuffer();

                const blob = new Blob([buffer], {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                });

                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");

                link.href = url;
                link.download = "EduSphere_Student_Template.xlsx";
                link.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);

            } catch (error) {
                showMessage("Unable to download Excel template.");
            }
        });

    // VALIDATE AND PREVIEW
    previewButton.addEventListener("click", async () => {
        if (busy) return;

        const academic = academicDetails();

        if (
            !academic.department ||
            !academic.semester ||
            !academic.section ||
            !academic.academicYear
        ) {
            showMessage("Select all academic details first.");
            return;
        }

        if (!selectedFile) {
            showMessage("Select an Excel file first.");
            return;
        }

        busy = true;
        resetPreview();
        previewButton.disabled = true;
        previewButton.textContent = "Reading Excel...";

        try {
            const workbook = new ExcelJS.Workbook();

            await workbook.xlsx.load(
                await selectedFile.arrayBuffer()
            );

            const sheet = workbook.worksheets[0];

            if (!sheet) {
                throw new Error("Excel sheet is empty.");
            }

            const headers = [
                sheet.getCell("A1").text.trim().toLowerCase(),
                sheet.getCell("B1").text.trim().toLowerCase(),
                sheet.getCell("C1").text.trim().toLowerCase()
            ];

            if (
                headers[0] !== "name" ||
                headers[1] !== "usn" ||
                headers[2] !== "email"
            ) {
                throw new Error(
                    "Excel columns must be Name, USN and Email."
                );
            }

            const rows = [];

            sheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return;

                const name = row.getCell(1).text.trim();
                const rollNumber = row.getCell(2).text.trim().toUpperCase();
                const email = row.getCell(3).text.trim().toLowerCase();

                if (name || rollNumber || email) {
                    rows.push({ name, rollNumber, email });
                }
            });

            if (!rows.length) {
                throw new Error("No student records found.");
            }

            if (rows.length > 100) {
                throw new Error("Maximum 100 students per import.");
            }

            const table = document.getElementById("previewTable");
            table.replaceChildren();

            let validCount = 0;

            rows.forEach((student, index) => {
                const valid =
                    student.name.length > 0 &&
                    student.name.length <= 100 &&
                    /^[A-Z0-9]{5,20}$/.test(student.rollNumber) &&
                    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email);

                if (valid) validCount++;

                const tr = document.createElement("tr");

                [
                    index + 1,
                    student.name,
                    student.rollNumber,
                    student.email,
                    valid ? "Ready" : "Invalid"
                ].forEach((value, column) => {
                    const td = document.createElement("td");
                    td.textContent = value;

                    if (column === 4) {
                        td.className = valid
                            ? "import-valid"
                            : "import-invalid";
                    }

                    tr.appendChild(td);
                });

                table.appendChild(tr);
            });

            students = rows;
            previewAcademic = academic;

            document.getElementById("previewCount").textContent =
                rows.length + " records found | " +
                validCount + " passed basic validation";

            document.getElementById("previewPanel").hidden = false;

            confirmButton.disabled = validCount === 0;

            showMessage("Preview generated successfully.", true);

            document.getElementById("previewPanel")
                .scrollIntoView({ behavior: "smooth" });

        } catch (error) {
            showMessage(error.message);

        } finally {
            busy = false;
            previewButton.disabled = false;
            previewButton.textContent = "Validate & Preview Students";
        }
    });

    // CONFIRM IMPORT
    confirmButton.addEventListener("click", async () => {
        if (busy || !students.length || !previewAcademic) return;

        const academic = academicDetails();

        if (JSON.stringify(academic) !== JSON.stringify(previewAcademic)) {
            resetPreview();
            showMessage("Academic details changed. Preview again.");
            return;
        }

        busy = true;
        confirmButton.disabled = true;
        previewButton.disabled = true;
        confirmButton.textContent = "Importing Students...";

        showMessage("Processing student records...");

        try {
            const response = await fetch("/api/import/students", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Bearer " +
                        sessionStorage.getItem("token")
                },
                body: JSON.stringify({
                    ...academic,
                    students
                }),
                signal: AbortSignal.timeout(60000)
            });

            if (response.status === 401) {
                sessionStorage.clear();
                location.replace("/");
                return;
            }

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Import failed.");
            }

            const data = result.data;

            document.getElementById("importedCount").textContent =
                data.imported;

            document.getElementById("duplicateCount").textContent =
                data.duplicates;

            document.getElementById("invalidCount").textContent =
                data.invalid;

            document.getElementById("failedCount").textContent =
                data.failed;

            const details = document.getElementById("importDetails");
            details.replaceChildren();

            data.details.forEach(item => {
                const p = document.createElement("p");

                p.textContent =
                    "Record " + (item.row - 1) + " | " +
                    item.rollNumber + " | " +
                    item.status +
                    (item.message ? " - " + item.message : "");

                details.appendChild(p);
            });

            document.getElementById("importResult").hidden = false;

            students = [];
            previewAcademic = null;

            showMessage("Student import completed.", true);

            document.getElementById("importResult")
                .scrollIntoView({ behavior: "smooth" });

        } catch (error) {
            showMessage(
                error.name === "TimeoutError"
                    ? "Import timed out. Check Student Directory before retrying."
                    : error.message
            );

        } finally {
            busy = false;
            previewButton.disabled = false;
            confirmButton.disabled = !students.length;
            confirmButton.textContent = "Confirm Student Import";
        }
    });
})();
