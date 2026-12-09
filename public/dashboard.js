
// 1. PAGE ELEMENTS
const navButtons = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");

const mobileMenu = document.getElementById("mobile-menu");

const signOutButtons = document.querySelectorAll(".signout-button");

const newAppointmentButton =
    document.getElementById("new-appointment-button");

const appointmentForm =
    document.getElementById("appointment-form");

const appointmentFormPanel =
    document.getElementById("appointment-form-panel");

const appointmentsList =
    document.getElementById("appointments-list");

const todayAppointments =
    document.getElementById("today-appointments");

const appointmentMessage =
    document.getElementById("appointment-message");

let currentStatus = "upcoming";

// 2. PAGE INFORMATION
const pageInfo = {
    dashboard: {
        title: "Dashboard",
        subtitle: "Here is your schedule for today."
    },

    appointments: {
        title: "Appointments",
        subtitle: "View and manage your scheduled meetings."
    },

    availability: {
        title: "Availability",
        subtitle: "Set the days and times when people can book you."
    },

    settings: {
        title: "Settings",
        subtitle: "Update your basic account information."
    }
};

// 3. NAVIGATION
function showPage(pageName) {

    const selectedPage =
        document.getElementById(pageName + "-page");

    if (!selectedPage || !pageInfo[pageName]) {
        return;
    }

    pages.forEach(page => {
        page.classList.remove("active");
    });

    selectedPage.classList.add("active");

    navButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    pageTitle.textContent = pageInfo[pageName].title;
    pageSubtitle.textContent = pageInfo[pageName].subtitle;

    if (mobileMenu) {
        mobileMenu.value = pageName;
    }

    if (pageName === "dashboard") {
        loadDashboard();
    }

    if (pageName === "appointments") {
        loadAppointments(currentStatus);
    }
}


navButtons.forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});


mobileMenu.addEventListener("change", () => {
    showPage(mobileMenu.value);
});

// 4. AUTHENTICATION
async function checkAuthentication() {

    try {

        const response = await fetch("/api/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {
            window.location.href = "index.html";
            return false;
        }

        const result = await response.json();

        const nameElement =
            document.querySelector(".account-name");

        const emailElement =
            document.querySelector(".account-email");

        const avatarElement =
            document.querySelector(".sidebar-footer .avatar");

        if (nameElement) {
            nameElement.textContent = result.user.fullName;
        }

        if (emailElement) {
            emailElement.textContent = result.user.email;
        }

        if (avatarElement) {

            avatarElement.textContent =
                result.user.fullName
                    .split(" ")
                    .map(part => part[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();

        }

        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        window.location.href = "index.html";

        return false;
    }
}



// 5. SIGN OUT


signOutButtons.forEach(button => {

    button.addEventListener("click", async () => {

        try {

            await fetch("/api/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            window.location.href = "index.html";

        } catch (error) {

            console.error("Sign out error:", error);

            alert("Could not sign out. Please try again.");
        }

    });

});



// 6. HELPER FUNCTIONS

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {
        credentials: "same-origin",
        ...options
    });

    const data = await response.json();

    if (response.status === 401) {
        window.location.href = "index.html";
        throw new Error("Your session has expired.");
    }

    if (!response.ok) {
        throw new Error(
            data.message || "Something went wrong."
        );
    }

    return data;
}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });

}


function formatTime(dateValue) {

    return new Date(dateValue).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
    });

}


function formatDate(dateValue) {

    return new Date(dateValue).toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
    });

}


function getDuration(startAt, endAt) {

    const minutes =
        (new Date(endAt) - new Date(startAt)) / 60000;

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);

    if (hours > 0 && remainingMinutes > 0) {
        return `${hours} hr ${remainingMinutes} min`;
    }

    if (hours > 0) {
        return `${hours} hr`;
    }

    return `${remainingMinutes} min`;
}


function getInitials(name) {

    return String(name || "")
        .split(" ")
        .filter(Boolean)
        .map(part => part[0])
        .join("")
        .substring(0, 2)
        .toUpperCase();

}



// 7. DASHBOARD STATISTICS


async function loadStatistics() {

    try {

        const stats = await apiRequest(
            "/api/appointments/stats"
        );

        document.getElementById("stat-today").textContent =
            stats.today;

        document.getElementById("stat-week").textContent =
            stats.thisWeek;

        document.getElementById("stat-hours").textContent =
            stats.hoursBooked;

    } catch (error) {

        console.error("Statistics error:", error);

    }

}



// 8. TODAY'S APPOINTMENTS


async function loadTodayAppointments() {

    try {

        const appointments = await apiRequest(
            "/api/appointments?status=upcoming"
        );

        const now = new Date();

        const today = now.toLocaleDateString();

        const todaysAppointments = appointments.filter(
            appointment => {

                const appointmentDate =
                    new Date(appointment.startAt);

                return appointmentDate.toLocaleDateString() === today;
            }
        );

        if (todaysAppointments.length === 0) {

            todayAppointments.innerHTML = `
                <p class="muted">
                    You don't have any appointments scheduled today.
                </p>
            `;

            return;
        }

        todayAppointments.innerHTML =
            todaysAppointments.map(appointment => `

                <div class="appointment-row">

                    <div class="avatar">
                        ${escapeHTML(getInitials(appointment.guestName))}
                    </div>

                    <div class="appointment-info">

                        <p class="appointment-name">
                            ${escapeHTML(appointment.guestName)}
                        </p>

                        <p class="appointment-meta">
                            ${escapeHTML(appointment.title)}
                            ·
                            ${getDuration(
                                appointment.startAt,
                                appointment.endAt
                            )}
                        </p>

                    </div>

                    <span class="time-tag">
                        ${formatTime(appointment.startAt)}
                    </span>

                </div>

            `).join("");

    } catch (error) {

        console.error("Today's appointments error:", error);

        todayAppointments.textContent =
            "Unable to load today's appointments.";

    }

}


// 9. LOAD COMPLETE DASHBOARD


async function loadDashboard() {

    await Promise.all([
        loadStatistics(),
        loadTodayAppointments()
    ]);

}



// 10. DISPLAY APPOINTMENTS


async function loadAppointments(status = "upcoming") {

    currentStatus = status;

    appointmentsList.innerHTML =
        '<p class="muted">Loading appointments...</p>';

    try {

        const appointments = await apiRequest(
            `/api/appointments?status=${status}`
        );

        if (appointments.length === 0) {

            appointmentsList.innerHTML = `
                <p class="empty-state">
                    No appointments found.
                </p>
            `;

            return;
        }

        appointmentsList.innerHTML =
            appointments.map(appointment => `

                <div class="appointment-row">

                    <div class="avatar">
                        ${escapeHTML(getInitials(appointment.guestName))}
                    </div>

                    <div class="appointment-info">

                        <p class="appointment-name">
                            ${escapeHTML(appointment.guestName)}
                        </p>

                        <p class="appointment-meta">
                            ${escapeHTML(appointment.title)}
                        </p>

                        <p class="appointment-meta">
                            ${escapeHTML(appointment.guestEmail)}
                        </p>

                        <p class="appointment-meta">
                            ${formatDate(appointment.startAt)}
                            ·
                            ${formatTime(appointment.startAt)}
                            –
                            ${formatTime(appointment.endAt)}
                        </p>

                        <p class="appointment-meta">
                            Status:
                            ${escapeHTML(appointment.status)}
                        </p>

                    </div>

                    ${
                        appointment.status === "upcoming"
                        ? `
                            <button
                                class="cancel-btn"
                                data-id="${escapeHTML(appointment._id)}"
                            >
                                Cancel
                            </button>
                        `
                        : `
                            <span class="status-tag">
                                Cancelled
                            </span>
                        `
                    }

                </div>

            `).join("");

    } catch (error) {

        console.error("Appointment loading error:", error);

        appointmentsList.textContent =
            error.message || "Unable to load appointments.";

    }

}



// 11. APPOINTMENT FILTERS


document.querySelectorAll(".filter-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        loadAppointments(button.dataset.status);

    });

});



// 12. CANCEL APPOINTMENTS


appointmentsList.addEventListener("click", async event => {

    const button = event.target.closest(".cancel-btn");

    if (!button) {
        return;
    }

    const appointmentId = button.dataset.id;

    const confirmed = confirm(
        "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) {
        return;
    }

    button.disabled = true;

    try {

        await apiRequest(
            `/api/appointments/${appointmentId}/cancel`,
            {
                method: "PUT"
            }
        );

        alert("Appointment cancelled successfully!");

        await loadAppointments(currentStatus);
        await loadDashboard();

    } catch (error) {

        alert(error.message);

        button.disabled = false;

    }

});



// 13. OPEN NEW APPOINTMENT FORM


newAppointmentButton.addEventListener("click", () => {

    showPage("appointments");

    appointmentFormPanel.classList.remove("hidden");

    appointmentMessage.textContent = "";

    appointmentForm.reset();

    document.getElementById("guest-name").focus();

});


document.getElementById("close-appointment-form")
    .addEventListener("click", () => {

        appointmentFormPanel.classList.add("hidden");

        appointmentForm.reset();

        appointmentMessage.textContent = "";

    });



// 14. CREATE APPOINTMENT


appointmentForm.addEventListener("submit", async event => {

    event.preventDefault();

    const guestName =
        document.getElementById("guest-name").value.trim();

    const guestEmail =
        document.getElementById("guest-email").value.trim();

    const title =
        document.getElementById("appointment-title").value.trim();

    const startValue =
        document.getElementById("appointment-start").value;

    const endValue =
        document.getElementById("appointment-end").value;

    const startAt = new Date(startValue);
    const endAt = new Date(endValue);

    if (
        !guestName ||
        !guestEmail ||
        !startValue ||
        !endValue ||
        Number.isNaN(startAt.getTime()) ||
        Number.isNaN(endAt.getTime()) ||
        endAt <= startAt
    ) {

        appointmentMessage.textContent =
            "Please enter valid appointment information.";

        return;
    }

    const submitButton =
        appointmentForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;

    appointmentMessage.textContent =
        "Creating appointment...";

    try {

        await apiRequest("/api/appointments", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                guestName,
                guestEmail,
                title: title || "Appointment",
                startAt: startAt.toISOString(),
                endAt: endAt.toISOString()

            })

        });

        appointmentMessage.textContent =
            "Appointment created successfully!";

        appointmentMessage.className = "success-message";

        appointmentForm.reset();

        await loadAppointments(currentStatus);
        await loadDashboard();

        setTimeout(() => {
            appointmentFormPanel.classList.add("hidden");
            appointmentMessage.className = "";
            appointmentMessage.textContent = "";
        }, 1200);

    } catch (error) {

        appointmentMessage.textContent = error.message;

        appointmentMessage.className = "error-message";

    } finally {

        submitButton.disabled = false;

    }

});


// 15. REFRESH DASHBOARD


document.getElementById("refresh-dashboard")
    .addEventListener("click", loadDashboard);



// 16. START DASHBOARD


document.body.style.display = "none";

checkAuthentication().then(authenticated => {

    if (authenticated) {

        document.body.style.display = "";

        showPage("dashboard");

    }

});
