

// ==========================================
// SMARTFIT - NAVIGATION
// ==========================================

function startApp() {
    window.location.href = "dashboard.html";
}

function startActivity() {
    window.location.href = "activity.html";
}


// ==========================================
// SMARTFIT REGISTRATION
// ==========================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();

        const email = document.getElementById("registerEmail")
            .value.trim().toLowerCase();

        const password = document.getElementById("registerPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        if (password.length < 8) {
            alert("Password must contain at least 8 characters!");
            return;
        }

        try {

            const response = await fetch(
                "http://localhost:8081/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        fullName: name,
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || data.error || "Registration failed!");
                return;
            }

            alert(data.message || "SMARTFIT account created successfully!");

            registerForm.reset();

        } catch (error) {

            console.error("Registration error:", error);

            alert("Cannot connect to SMARTFIT server. Make sure your backend is running.");

        }

    });

}


// ==========================================
// SMARTFIT LOGIN
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();

        const password = document.getElementById("loginPassword").value;

        try {

            const response = await fetch(
                "http://localhost:8081/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || data.message || "Invalid email or password!");
                return;
            }

            sessionStorage.setItem(
                "smartfitCurrentUser",
                JSON.stringify({
                    userId: data.userId,
                    name: data.fullName,
                    email: data.email
                })
            );

            alert("Welcome to SMARTFIT!");

            window.location.href = "dashboard.html";

        } catch (error) {

            console.error("Login error:", error);

            alert("Cannot connect to SMARTFIT server!");

        }

    });

}


// ==========================================
// SMARTFIT DASHBOARD PROFILE
// ==========================================

const welcomeTitle = document.getElementById("welcomeTitle");

if (welcomeTitle) {

    const savedUser = sessionStorage.getItem("smartfitCurrentUser");

    if (!savedUser) {

        window.location.href = "login.html";

    } else {

        try {

            const currentUser = JSON.parse(savedUser);

            const userName = currentUser.name || "Athlete";

            welcomeTitle.textContent =
                "Welcome back, " + userName + "!";

            const emailElement =
                document.getElementById("welcomeEmail");

            if (emailElement) {
                emailElement.textContent = currentUser.email || "";
            }

            const shortName =
                document.getElementById("userNameShort");

            if (shortName) {
                shortName.textContent = userName;
            }

            const avatar =
                document.getElementById("userAvatar");

            if (avatar) {
                avatar.textContent =
                    userName.charAt(0).toUpperCase();
            }

        } catch (error) {

            sessionStorage.removeItem("smartfitCurrentUser");

            window.location.href = "login.html";

        }

    }

}


// ==========================================
// SMARTFIT LOGOUT
// ==========================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", function() {

        sessionStorage.removeItem("smartfitCurrentUser");

        alert("You have logged out successfully!");

        window.location.href = "login.html";

    });

}


// ==========================================
// SMARTFIT - LOAD USER PROFILE
// ==========================================

async function loadUserProfile() {

    const weightElement =
        document.getElementById("userWeight");

    if (!weightElement) return;

    const savedUser =
        sessionStorage.getItem("smartfitCurrentUser");

    if (!savedUser) return;

    try {

        const currentUser = JSON.parse(savedUser);

        const response = await fetch(
            "http://localhost:8081/api/users/" +
            encodeURIComponent(currentUser.userId)
        );

        if (!response.ok) {
            throw new Error("Unable to load user profile.");
        }

        const user = await response.json();

        if (user.weightKg !== null && user.weightKg !== undefined) {

            weightElement.textContent =
                Number(user.weightKg).toFixed(1) + " kg";

        } else {

            weightElement.textContent = "-- kg";

        }

    } catch (error) {

        console.error("SMARTFIT Profile Error:", error);

        weightElement.textContent = "-- kg";

    }

}


// ==========================================
// SMARTFIT - LOAD MY ACTIVITIES
// ==========================================

async function loadMyActivities() {

    const tableBody =
        document.getElementById("activitiesTableBody");

    if (!tableBody) return;

    const savedUser =
        sessionStorage.getItem("smartfitCurrentUser");

    if (!savedUser) {
        tableBody.textContent =
            "Please log in to view your activities.";
        return;
    }

    try {

        const currentUser = JSON.parse(savedUser);

        const response = await fetch(
            "http://localhost:8081/api/activities/user/" +
            encodeURIComponent(currentUser.userId)
        );

        if (!response.ok) {
            throw new Error("Unable to load activities.");
        }

        const activities = await response.json();


        // ==================================
        // CALCULATE DASHBOARD STATISTICS
        // ==================================

        let totalDistance = 0;
        let totalDuration = 0;

        const totalActivities = activities.length;

        activities.forEach(activity => {

            totalDistance +=
                Number(activity.distanceMeters || 0);

            totalDuration +=
                Number(activity.durationSeconds || 0);

        });

        const distanceKm = totalDistance / 1000;

        const trainingHours = totalDuration / 3600;


        // TOTAL DISTANCE

        const distanceElement =
            document.getElementById("totalDistance");

        if (distanceElement) {

            distanceElement.textContent =
                distanceKm.toFixed(2) + " km";

        }


        // TOTAL ACTIVITIES

        const activitiesElement =
            document.getElementById("totalActivities");

        if (activitiesElement) {

            activitiesElement.textContent =
                totalActivities;

        }


        // TOTAL TRAINING TIME

        const trainingElement =
            document.getElementById("totalTrainingTime");

        if (trainingElement) {

            trainingElement.textContent =
                trainingHours.toFixed(1) + " hrs";

        }


        // ==================================
        // DISPLAY MY ACTIVITIES
        // ==================================

        tableBody.replaceChildren();

        if (activities.length === 0) {

            const row = document.createElement("tr");

            const cell = document.createElement("td");

            cell.colSpan = 4;

            cell.textContent =
                "No activities found. Start your first workout!";

            row.appendChild(cell);

            tableBody.appendChild(row);

            return;

        }


        activities.forEach(activity => {

            const row = document.createElement("tr");


            // SPORT TYPE

            const sport = document.createElement("td");

            sport.textContent = activity.sportType;


            // DISTANCE

            const distance = document.createElement("td");

            distance.textContent =
                (Number(activity.distanceMeters || 0) / 1000)
                .toFixed(2) + " km";


            // DURATION

            const duration = document.createElement("td");

            const seconds =
                Number(activity.durationSeconds || 0);

            const hours =
                Math.floor(seconds / 3600);

            const minutes =
                Math.floor((seconds % 3600) / 60);

            const remainingSeconds =
                seconds % 60;

            duration.textContent =
                String(hours).padStart(2, "0") + ":" +
                String(minutes).padStart(2, "0") + ":" +
                String(remainingSeconds).padStart(2, "0");


            // DATE

            const date = document.createElement("td");

            date.textContent = activity.createdAt
                ? new Date(activity.createdAt).toLocaleDateString()
                : "Date unavailable";


            row.append(
                sport,
                distance,
                duration,
                date
            );

            tableBody.appendChild(row);

        });

    } catch (error) {

        console.error(
            "SMARTFIT Activities Error:",
            error
        );

        tableBody.textContent =
            "Unable to load activities. Check your backend connection.";

    }

}


// ==========================================
// START SMARTFIT DASHBOARD DATA
// ==========================================

document.addEventListener("DOMContentLoaded", function() {

    loadMyActivities();

    loadUserProfile();

});



