const deleteId = new URLSearchParams(location.search).get("id");
const deleteButton = document.getElementById("deleteButton");
const confirmDelete = document.getElementById("confirmDelete");
const deleteMessage = document.getElementById("deleteMessage");

let deleteReady = false;

async function deleteApi(endpoint, method = "GET") {

    const response = await fetch(endpoint, {
        method,
        headers: {
            Authorization: "Bearer " + sessionStorage.getItem("token")
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        location.replace("/");
        throw new Error("Session expired");
    }

    if (response.status === 204) return null;

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed");
    }

    return result;
}

async function loadDeleteStudent() {

    if (!deleteId || !/^[a-f0-9]{24}$/i.test(deleteId)) {
        deleteMessage.textContent = "Invalid student ID.";
        return;
    }

    deleteMessage.textContent = "Loading student details...";

    try {

        const [result, accounts] = await Promise.all([
            deleteApi("/api/students/" + deleteId),
            deleteApi("/api/accounts")
        ]);

        const student = result.data;

        document.getElementById("deleteName").textContent = student.name;
        document.getElementById("deleteUSN").textContent = student.rollNumber;
        document.getElementById("deleteEmail").textContent = student.email;

        document.getElementById("deleteStatus").textContent =
            student.isActive ? "Active" : "Inactive";

        document.getElementById("deleteDetails").hidden = false;

        const linkedAccount = accounts.data.some(account => {
            const linkedId = account.studentId?._id || account.studentId;
            return String(linkedId) === deleteId;
        });

        if (linkedAccount) {
            deleteMessage.textContent =
                "This student has a linked account. Unlink the account before deleting.";
            confirmDelete.disabled = true;
            return;
        }

        deleteReady = true;
        deleteMessage.textContent = "";

    } catch (error) {
        deleteMessage.textContent = error.message;
    }
}

confirmDelete.addEventListener("change", () => {
    deleteButton.disabled = !deleteReady || !confirmDelete.checked;
});

deleteButton.addEventListener("click", async () => {

    if (!deleteReady || !confirmDelete.checked) return;

    deleteButton.disabled = true;
    confirmDelete.disabled = true;
    deleteButton.textContent = "Deleting...";

    try {

        const accounts = await deleteApi("/api/accounts");

        const linkedAccount = accounts.data.some(account => {
            const linkedId = account.studentId?._id || account.studentId;
            return String(linkedId) === deleteId;
        });

        if (linkedAccount) {
            deleteReady = false;
            throw new Error("Cannot delete a student with a linked account.");
        }

        await deleteApi("/api/students/" + deleteId, "DELETE");

        deleteReady = false;

        deleteMessage.textContent = "Student deleted successfully.";
        deleteMessage.classList.add("success");

        setTimeout(() => {
            location.replace("/management/students.html");
        }, 1500);

    } catch (error) {

        deleteMessage.textContent = error.message;
        confirmDelete.disabled = !deleteReady;
        deleteButton.disabled = !deleteReady || !confirmDelete.checked;
        deleteButton.textContent = "Delete Student";
    }
});

if (sessionStorage.getItem("token")) {
    loadDeleteStudent();
}
