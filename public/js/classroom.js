(() => {
    const classroomId =
        new URLSearchParams(location.search).get("id");

    const message =
        document.getElementById("classroomPageMessage");

    const table =
        document.getElementById("classroomStudentTable");

    const refreshButton =
        document.getElementById("refreshClassroom");

    let classroom = null;
    let students = [];

    function showMessage(text, success = false) {
        message.textContent = text;
        message.classList.toggle("success", success);
    }

    // LOAD CLASSROOM
    async function loadClassroom() {

        if (!classroomId ||
            !/^[a-f0-9]{24}$/i.test(classroomId)) {
            showMessage("Invalid classroom ID.");
            document.getElementById("subjectTitle")
                .textContent = "Classroom Unavailable";
            return;
        }

        refreshButton.disabled = true;
        showMessage("Loading classroom details...");

        try {
            const response = await fetch(
                "/api/classrooms/" + encodeURIComponent(classroomId),
                {
                    headers: {
                        Authorization: "Bearer " +
                            sessionStorage.getItem("token")
                    }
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
                    result.message || "Unable to load classroom."
                );
            }

            classroom = result.data;
            students = classroom.students || [];

            updateClassroomHeader();
            renderStudents();

            showMessage("");

        } catch (error) {
            classroom = null;
            students = [];
            table.replaceChildren();

            document.getElementById("subjectTitle")
                .textContent = "Classroom Unavailable";

            document.getElementById("classroomInformation")
                .textContent = "";

            document.getElementById("classroomState")
                .textContent = "";

            document.getElementById("totalClassStudents")
                .textContent = "--";

            document.getElementById("studentListCount")
                .textContent = "";

            document.getElementById("emptyClassroom")
                .hidden = true;

            showMessage(error.message);

        } finally {
            refreshButton.disabled = false;
        }
    }

    // UPDATE CLASSROOM HEADER
    function updateClassroomHeader() {

        document.getElementById("subjectTitle").textContent =
            classroom.subjectName;

        document.getElementById("classroomInformation").textContent =
            classroom.subjectCode + " | " +
            classroom.department + " | Semester " +
            classroom.semester + " | Section " +
            classroom.section;

        document.getElementById("classroomState").textContent =
            classroom.isActive
                ? "Active Classroom"
                : "Archived Classroom - Current Matching Students";

        document.getElementById("totalClassStudents").textContent =
            students.length;

        document.title =
            classroom.subjectName + " | EduSphere";
    }

    // DISPLAY STUDENTS
    function renderStudents() {

        if (!classroom) return;

        const search = document
            .getElementById("searchClassStudents")
            .value.trim().toLowerCase();

        const filtered = students.filter(student =>
            student.name.toLowerCase().includes(search) ||
            student.rollNumber.toLowerCase().includes(search)
        );

        table.replaceChildren();

        filtered.forEach((student, index) => {

            const tr = document.createElement("tr");

            const values = [
                index + 1,
                student.name,
                student.rollNumber,
                student.department,
                student.semester,
                student.section,
                student.isActive ? "Active" : "Inactive"
            ];

            values.forEach((value, column) => {

                const td = document.createElement("td");
                td.textContent = value ?? "--";

                if (column === 6 && student.isActive) {
                    td.className = "classroom-student-active";
                }

                tr.appendChild(td);
            });

            table.appendChild(tr);
        });

        document.getElementById("studentListCount").textContent =
            "Showing " + filtered.length +
            " of " + students.length + " students";

        document.getElementById("emptyClassroom").hidden =
            filtered.length !== 0;
    }

    // TAB NAVIGATION
    document.querySelectorAll(".classroom-tab")
        .forEach(button => {

            button.addEventListener("click", () => {

                document.querySelectorAll(".classroom-tab")
                    .forEach(tab => {
                        tab.classList.remove("active");
                    });

                document.querySelectorAll(".classroom-section")
                    .forEach(panel => {
                        panel.hidden = true;
                    });

                button.classList.add("active");

                document.getElementById(button.dataset.panel)
                    .hidden = false;
            });
        });

    document.getElementById("searchClassStudents")
        .addEventListener("input", renderStudents);

    refreshButton.addEventListener("click", loadClassroom);

    if (sessionStorage.getItem("token")) {
        loadClassroom();
    }
})();

