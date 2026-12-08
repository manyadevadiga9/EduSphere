(() => {

    const user = JSON.parse(
        sessionStorage.getItem("user") || "null"
    );

    const token = sessionStorage.getItem("token");

    if (!user || !token || user.role !== "student") {
        location.replace("/");
        return;
    }

    const navigation = [
        ["dashboard.html", "▦", "Dashboard"],
        ["subjects.html", "▣", "My Subjects"],
        ["marks.html", "▤", "My Marks"],
        ["performance.html", "▥", "Performance"],
        ["enrollment.html", "♟", "Enrollment Details"],
        ["profile.html", "◎", "My Profile"],
        ["settings.html", "⚙", "Settings"]
    ];

    const currentPage = location.pathname.split("/").pop();

    const sidebar = document.getElementById("sidebar");

    sidebar.innerHTML = `
        <div class="portal-brand">
            <h1>Edu<span>Sphere</span></h1>
            <p>STUDENT PORTAL</p>
        </div>

        <div class="portal-nav-label">WORKSPACE</div>

        <nav class="portal-navigation">
            ${navigation.map(([file, icon, label]) => `
                <a href="/student/${file}"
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

    document.getElementById("studentName").textContent =
        user.name || "Student";

    document.getElementById("studentAvatar").textContent =
        (user.name || "S").charAt(0).toUpperCase();

    document.getElementById("logoutButton")
        .addEventListener("click", () => {

            sessionStorage.removeItem("token");
            sessionStorage.removeItem("refreshToken");
            sessionStorage.removeItem("user");

            location.replace("/");
        });

    const menuButton = document.getElementById("menuButton");
    const overlay = document.getElementById("sidebarOverlay");

    function toggleSidebar(open) {

        sidebar.classList.toggle("mobile-open", open);
        overlay.classList.toggle("visible", open);

        menuButton.setAttribute(
            "aria-expanded", String(open)
        );
    }

    menuButton.addEventListener("click", () => {
        toggleSidebar(
            !sidebar.classList.contains("mobile-open")
        );
    });

    overlay.addEventListener("click", () => {
        toggleSidebar(false);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") toggleSidebar(false);
    });

    window.studentApi = async function(endpoint) {

        const response = await fetch(
            "/api/student/" + endpoint,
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
            throw new Error("Session expired.");
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to retrieve academic data."
            );
        }

        return result;
    };

})();
