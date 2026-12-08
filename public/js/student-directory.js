const directoryTable = document.getElementById("studentTable");
const directorySearch = document.getElementById("studentSearch");
const statusFilter = document.getElementById("statusFilter");
const sortFilter = document.getElementById("sortFilter");
const directoryMessage = document.getElementById("directoryMessage");

let allStudents = [];
let currentPage = 1;
const pageSize = 10;

async function directoryApi(endpoint, method = "GET") {
    const response = await fetch(endpoint, {
        method,
        headers: {
            Authorization: "Bearer " + sessionStorage.getItem("token")
        }
    });

    if (response.status === 401) {
        sessionStorage.clear();
        window.location.replace("/");
        throw new Error("Session expired");
    }

    if (response.status === 204) return null;

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed");
    }

    return result;
}

function getAverage(student) {
    return student.academicAverage ?? null;
}

async function loadStudents() {

    directoryMessage.textContent =
        "Loading student records...";

    try {

        const result = await directoryApi(
            "/api/academic-performance"
        );

        allStudents = result.data;

        directoryMessage.textContent = "";

        renderStudents();

    } catch (error) {

        directoryMessage.textContent = error.message;
    }
}

function renderStudents() {
    const search = directorySearch.value.trim().toLowerCase();
    const status = statusFilter.value;
    const sort = sortFilter.value;

    let records = allStudents.filter(student => {
        const matchesSearch = [
            student.name,
            student.rollNumber,
            student.email
        ].some(value =>
            String(value || "").toLowerCase().includes(search)
        );

        const matchesStatus =
            status === "all" ||
            (status === "active" && student.isActive) ||
            (status === "inactive" && !student.isActive);

        return matchesSearch && matchesStatus;
    });

    if (sort === "name") {
        records.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sort === "marks") {
        records.sort((a, b) =>
            (getAverage(b) ?? -1) - (getAverage(a) ?? -1)
        );
    }

    if (sort === "newest") {
        records.sort((a, b) =>
            new Date(b.enrolledAt) - new Date(a.enrolledAt)
        );
    }

    const totalPages = Math.max(
        1, Math.ceil(records.length / pageSize)
    );

    currentPage = Math.min(currentPage, totalPages);

    const visibleRecords = records.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const pageNumbers = document.getElementById("pageNumbers");

    pageNumbers.replaceChildren();

    for (let page = 1; page <= totalPages; page++) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = page;
        button.className = "page-number";

        if (page === currentPage) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        button.addEventListener("click", () => {
            currentPage = page;
            renderStudents();
        });

        pageNumbers.appendChild(button);
    }

    directoryTable.replaceChildren();

    document.getElementById("studentCount").textContent =
        records.length + " matching student records";

    document.getElementById("pageInfo").textContent =
        "Page " + currentPage + " of " + totalPages;

    document.getElementById("previousPage").disabled =
        currentPage <= 1;

    document.getElementById("nextPage").disabled =
        currentPage >= totalPages;

    if (!visibleRecords.length) {
        const cell = directoryTable.insertRow().insertCell();
        cell.colSpan = 6;
        cell.textContent = "No matching students found.";
        return;
    }

    visibleRecords.forEach(student => {
        const row = directoryTable.insertRow();

        const nameCell = row.insertCell();
        const avatar = document.createElement("span");

        avatar.className = "student-initials";
        avatar.textContent = (student.name || "?")
            .trim().split(/\s+/).slice(0, 2)
            .map(word => word.charAt(0))
            .join("").toUpperCase();

        nameCell.append(avatar, student.name);

        row.insertCell().textContent = student.rollNumber;
        row.insertCell().textContent = student.email;

        const average = getAverage(student);

        row.insertCell().textContent =
            average === null ? "N/A" : average.toFixed(1) + "%";

        const statusCell = row.insertCell();
        const badge = document.createElement("span");

        badge.className = "student-status " +
            (student.isActive ? "active" : "inactive");

        badge.textContent = student.isActive
            ? "Active" : "Inactive";

        statusCell.appendChild(badge);

        const actions = row.insertCell();

        const view = document.createElement("a");
        view.className = "directory-action view";
        view.textContent = "View";
        view.href = "/management/view-student.html?id=" +
            encodeURIComponent(student._id);

        const edit = document.createElement("a");
        edit.className = "directory-action edit";
        edit.textContent = "Edit";
        edit.href = "/management/edit-student.html?id=" +
            encodeURIComponent(student._id);

        const remove = document.createElement("a");
        remove.className = "directory-action delete";
        remove.textContent = "Delete";
        remove.href = "/management/delete-student.html?id=" +
            encodeURIComponent(student._id);

        actions.append(view, edit, remove);
    });
}

[directorySearch, statusFilter, sortFilter].forEach(element => {
    element.addEventListener("input", () => {
        currentPage = 1;
        renderStudents();
    });
});

document.getElementById("previousPage").addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        renderStudents();
    }
});

document.getElementById("nextPage").addEventListener("click", () => {
    currentPage++;
    renderStudents();
});



if (sessionStorage.getItem("token")) {
    loadStudents();
}



