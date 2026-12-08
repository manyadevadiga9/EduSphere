const accountList = document.getElementById("accountList");
const accountSearch = document.getElementById("accountSearch");
const accountMessage = document.getElementById("accountMessage");

let accounts = [];
let selectedStatus = "all";
let processing = false;

async function accountApi(endpoint, method = "GET", payload) {
    const response = await fetch("/api/accounts" + endpoint, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + sessionStorage.getItem("token")
        },
        body: payload ? JSON.stringify(payload) : undefined
    });

    if (response.status === 401) {
        sessionStorage.clear();
        location.replace("/");
        throw new Error("Session expired");
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Request failed");
    }

    return result;
}

function showAccountMessage(text, success = false) {
    accountMessage.textContent = text;
    accountMessage.classList.toggle("success", success);
}

async function loadAccounts() {
    try {
        const result = await accountApi("");
        accounts = result.data;

        ["pending", "approved", "rejected"].forEach(status => {
            const id = "approval" +
                status.charAt(0).toUpperCase() +
                status.slice(1);

            document.getElementById(id).textContent =
                accounts.filter(a => a.approvalStatus === status).length;
        });

        renderAccounts();
        return true;

    } catch (error) {
        showAccountMessage(error.message);
        return false;
    }
}

function createAccountButton(text, className, action) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;
    button.className = className;
    button.disabled = processing;
    button.addEventListener("click", action);

    return button;
}

async function performAction(endpoint, payload) {
    if (processing) return;

    processing = true;
    renderAccounts();
    showAccountMessage("Processing request...");

    try {
        const result = await accountApi(endpoint, "POST", payload);

        if (await loadAccounts()) {
            showAccountMessage(result.message, true);
        }

    } catch (error) {
        showAccountMessage(error.message);

    } finally {
        processing = false;
        renderAccounts();
    }
}

function renderAccounts() {
    const query = accountSearch.value.trim().toLowerCase();

    const filtered = accounts.filter(account => {
        const matchesStatus =
            selectedStatus === "all" ||
            account.approvalStatus === selectedStatus;

        const matchesSearch = [
            account.name,
            account.email,
            account.studentId?.rollNumber
        ].some(value =>
            String(value || "").toLowerCase().includes(query)
        );

        return matchesStatus && matchesSearch;
    });

    accountList.replaceChildren();

    document.getElementById("accountCount").textContent =
        filtered.length + " matching accounts";

    if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "account-empty";
        empty.textContent = "No matching student registrations found.";
        accountList.appendChild(empty);
        return;
    }

    filtered.forEach(account => {
        const card = document.createElement("article");
        card.className = "account-card";

        const header = document.createElement("div");
        header.className = "account-card-header";

        const avatar = document.createElement("div");
        avatar.className = "account-avatar";
        avatar.textContent = (account.name || "?")
            .trim().split(/\s+/).slice(0, 2)
            .map(word => word.charAt(0))
            .join("").toUpperCase();

        const info = document.createElement("div");
        info.className = "account-info";

        const name = document.createElement("h3");
        name.textContent = account.name;

        const email = document.createElement("p");
        email.textContent = account.email;

        info.append(name, email);

        const status = account.approvalStatus;

        const badge = document.createElement("span");
        badge.className = "approval-badge " + status;
        badge.textContent =
            status.charAt(0).toUpperCase() + status.slice(1);

        header.append(avatar, info, badge);
        card.appendChild(header);

        const verification = document.createElement("div");
        verification.className = "account-verification";

        const actions = document.createElement("div");
        actions.className = "account-actions";

        if (status === "approved") {
            const linked = document.createElement("p");

            linked.textContent = "Linked USN: " +
                (account.studentId?.rollNumber || "Unavailable");

            verification.appendChild(linked);

            const revoke = createAccountButton(
                "Revoke Access",
                "revoke-account",
                () => performAction("/" + account._id + "/revoke")
            );

            actions.appendChild(revoke);

        } else {
            const label = document.createElement("label");
            label.textContent = "Verify Student USN";

            const usn = document.createElement("input");
            usn.className = "account-usn-input";
            usn.placeholder = "Enter student's USN";
            usn.id = "usn-" + account._id;
            usn.disabled = processing;

            label.htmlFor = usn.id;

            verification.append(label, usn);

            const approve = createAccountButton(
                "Approve Account",
                "approve-account",
                () => {
                    if (!usn.value.trim()) {
                        showAccountMessage("Enter the student's USN.");
                        return;
                    }

                    performAction("/link", {
                        email: account.email,
                        rollNumber: usn.value.trim().toUpperCase()
                    });
                }
            );

            actions.appendChild(approve);

            if (status === "pending") {
                const reject = createAccountButton(
                    "Reject",
                    "reject-account",
                    () => performAction("/" + account._id + "/reject")
                );

                actions.appendChild(reject);
            }
        }

        verification.appendChild(actions);
        card.appendChild(verification);
        accountList.appendChild(card);
    });
}

document.querySelectorAll(".account-filter").forEach(button => {
    button.addEventListener("click", () => {
        selectedStatus = button.dataset.status;

        document.querySelectorAll(".account-filter")
            .forEach(item => item.classList.remove("active"));

        button.classList.add("active");
        renderAccounts();
    });
});

accountSearch.addEventListener("input", renderAccounts);

document.getElementById("refreshAccounts")
    .addEventListener("click", () => {
        if (!processing) loadAccounts();
    });

if (sessionStorage.getItem("token")) {
    loadAccounts();
}
