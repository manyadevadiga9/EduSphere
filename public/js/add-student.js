const addForm = document.getElementById("addStudentForm");
const addMessage = document.getElementById("addStudentMessage");

document.getElementById("enrolledAt").value =
    new Date().toLocaleDateString("en-CA");

function showAddMessage(text, success = false) {
    addMessage.textContent = text;
    addMessage.classList.toggle("success", success);
}

// SAVE STUDENT
addForm.addEventListener("submit", async event => {

    event.preventDefault();

    const button = addForm.querySelector('[type="submit"]');
    
    

    showAddMessage("");

    const payload = {
        department: document.getElementById("department").value,
        semester: Number(document.getElementById("semester").value),
        section: document.getElementById("section").value,
        academicYear: document.getElementById("academicYear").value,
        name: document.getElementById("studentName").value.trim(),
        rollNumber: document.getElementById("rollNumber").value.trim().toUpperCase(),
        email: document.getElementById("studentEmail").value.trim().toLowerCase(),
        enrolledAt: document.getElementById("enrolledAt").value,
        isActive: document.getElementById("studentStatus").value === "true",
        marks: []
    };

    if (!payload.name || !payload.rollNumber || !payload.email) {
        showAddMessage("Please complete all required fields.");
        return;
    }

    button.disabled = true;
    button.textContent = "Saving Student...";

    try {

        const response = await fetch("/api/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + sessionStorage.getItem("token")
            },
            body: JSON.stringify(payload)
        });

        if (response.status === 401) {
            sessionStorage.clear();
            window.location.replace("/");
            return;
        }

        const result = await response.json();

        if (response.status === 409) {
            throw new Error("Student USN or email already exists.");
        }

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to add student.");
        }

        showAddMessage("Student added successfully!", true);

        setTimeout(() => {
            window.location.href = "/management/students.html";
        }, 1500);

    } catch (error) {

        showAddMessage(error.message);
        button.disabled = false;
        button.textContent = "Save Student";

    }
});


