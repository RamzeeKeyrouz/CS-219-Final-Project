
// Authentication check function
async function checkAuthentication() {
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            window.location.href = "index.html";
            return false;
        }

        const result = await response.json();

        // Display the actual logged-in user's information
        const nameElement = document.querySelector(".account-name");
        const emailElement = document.querySelector(".account-email");
        const avatarElement = document.querySelector(".sidebar-footer .avatar");

        if (nameElement) {
            nameElement.textContent = result.user.fullName;
        }

        if (emailElement) {
            emailElement.textContent = result.user.email;
        }

        if (avatarElement) {
            avatarElement.textContent = result.user.fullName
                .split(" ")
                .map(part => part[0])
                .join("")
                .substring(0, 2)
                .toUpperCase();
        }

        return true;

    } catch (error) {
        console.error("Authentication check failed:", error);
        window.location.href = "index.html";
        return false;
    }
}

// Verify the session before displaying dashboard content
document.body.style.display = "none";

checkAuthentication().then(authenticated => {
    if (authenticated) {
        document.body.style.display = "";
    }
});

// 1. Find the elements we need
const navButtons = document.querySelectorAll(".nav-link");     // the 4 menu buttons
const pages = document.querySelectorAll(".page");              // the 4 <section class="page">
const pageTitle = document.getElementById("page-title");
const pageSubtitle = document.getElementById("page-subtitle");
const mobileMenu = document.getElementById("mobile-menu");
const signOutButtons = document.querySelectorAll(".signout-button");

// 2. The title and subtitle for each page (text from the Figma prototype)
const pageInfo = {
  dashboard: { title: "Dashboard", subtitle: "Here is your schedule for today." },
  appointments: { title: "Appointments", subtitle: "View and manage your scheduled meetings." },
  availability: { title: "Availability", subtitle: "Set the days and times when people can book you." },
  someygujg: { title: "someygujg", subtitle: "Set the days and times when people can book you." },
  settings: { title: "Settings", subtitle: "Update your basic account information." }
};

// 3. Show one page and hide the others
function showPage(pageName) {
  // a) Hide every page...
  pages.forEach(function (page) {
    page.classList.remove("active");
  });

  // b) ...then show only the one we want. Example: "settings" -> id "settings-page"
  document.getElementById(pageName + "-page").classList.add("active");

  // c) Highlight the matching menu button
  navButtons.forEach(function (button) {
    if (button.dataset.page === pageName) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  });

  // d) Change the heading at the top
  pageTitle.textContent = pageInfo[pageName].title;
  pageSubtitle.textContent = pageInfo[pageName].subtitle;

  // e) Keep the phone dropdown showing the same page
  mobileMenu.value = pageName;
}

// 4. When a sidebar button is clicked, show its page
navButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.page);
  });
});

// 5. When the phone dropdown changes, show that page
mobileMenu.addEventListener("change", function () {
  showPage(mobileMenu.value);
});

// Sign out and destroy the MongoDB session
signOutButtons.forEach(function (button) {
    button.addEventListener("click", async function () {
        try {
            await fetch("/api/logout", {
                method: "POST"
            });

            window.location.href = "index.html";

        } catch (error) {
            console.error("Sign out failed:", error);
            alert("Unable to sign out. Please try again.");
        }
    });
});

// 7. Start on the Dashboard page
showPage("dashboard");
