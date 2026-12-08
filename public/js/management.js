const user = JSON.parse(sessionStorage.getItem("user") || "null");
const token = sessionStorage.getItem("token");

if (!user || !token || user.role !== "management") {
    window.location.replace("/");
} else {
    initializeManagement();
}

function initializeManagement() {
    const navigation = [
        ["dashboard.html", "▦", "Dashboard"],
        ["classrooms.html", "▣", "My Classrooms"],
        ["students.html", "♟", "Student Directory"],
        ["add-student.html", "+", "Add Student"],
        ["marks.html", "▤", "Marks Management"],
        ["analytics.html", "▥", "Analytics & Reports"],
        ["accounts.html", "✓", "Account Approval"],
        ["profile.html", "◎", "My Profile"],
        ["settings.html", "⚙", "Settings"]
    ];

    const currentPage = window.location.pathname.split("/").pop();

    const sidebar = document.getElementById("sidebar");

    sidebar.innerHTML = `
        <div class="portal-brand">
            <h1>Edu<span>Sphere</span></h1>
            <p>MANAGEMENT PORTAL</p>
        </div>

        <div class="portal-nav-label">WORKSPACE</div>

        <nav class="portal-navigation">
            ${navigation.map(([file, icon, label]) => `
                <a href="/management/${file}"
                   class="portal-nav-item ${file === currentPage ? "active" : ""}">
                    <span class="nav-icon">${icon}</span>
                    <span>${label}</span>
                </a>
            `).join("")}
        </nav>

        <div class="portal-bottom">
            <p>Atria Institute of Technology</p>
            <button id="logoutButton">Logout</button>
        </div>
    `;

    document.getElementById("adminName").textContent =
        user.name || "Administrator";

    document.getElementById("adminAvatar").textContent =
        (user.name || "A").charAt(0).toUpperCase();

    document.getElementById("logoutButton").addEventListener("click", () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("user");
        window.location.replace("/");
    });

    const menuButton = document.getElementById("menuButton");
    const overlay = document.getElementById("sidebarOverlay");

    function toggleSidebar(open) {
        sidebar.classList.toggle("mobile-open", open);
        overlay.classList.toggle("visible", open);
        menuButton.setAttribute("aria-expanded", String(open));
    }

    menuButton.addEventListener("click", () => {
        toggleSidebar(!sidebar.classList.contains("mobile-open"));
    });

    overlay.addEventListener("click", () => toggleSidebar(false));

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") toggleSidebar(false);
    });
}



