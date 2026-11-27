
// ==========================================
// SMARTFIT GPS RUNNING TRACKER
// ==========================================

let watchId = null;
let startTime = null;
let elapsedTime = 0;
let timerInterval = null;

let totalDistance = 0;
let previousPosition = null;

let isRunning = false;
let isPaused = false;

// HTML ELEMENTS

const gpsStatus = document.getElementById("gpsStatus");
const gpsCoordinates = document.getElementById("gpsCoordinates");

const distanceElement = document.getElementById("distance");
const durationElement = document.getElementById("duration");
const paceElement = document.getElementById("pace");
const speedElement = document.getElementById("speed");

const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");
const finishButton = document.getElementById("finishButton");

// ==========================================
// DISTANCE CALCULATION
// ==========================================

function calculateDistance(lat1, lon1, lat2, lon2) {

    const earthRadius = 6371000;

    const toRadians = degrees => degrees * Math.PI / 180;

    const latitudeDifference = toRadians(lat2 - lat1);
    const longitudeDifference = toRadians(lon2 - lon1);

    const a =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(longitudeDifference / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
}

// ==========================================
// TIME FORMATTING
// ==========================================

function formatTime(seconds) {

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return (
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}

// ==========================================
// UPDATE WORKOUT STATISTICS
// ==========================================

function updateStatistics() {

    const hours = elapsedTime / 3600;
    const distanceKm = totalDistance / 1000;

    distanceElement.innerHTML = distanceKm.toFixed(2) + " <span>km</span>";

    durationElement.textContent = formatTime(elapsedTime);

    if (distanceKm > 0) {

        const pace = (elapsedTime / 60) / distanceKm;

        const paceMinutes = Math.floor(pace);

        const paceSeconds = Math.floor((pace - paceMinutes) * 60);

        paceElement.innerHTML =
            paceMinutes + ":" +
            String(paceSeconds).padStart(2, "0") +
            " <span>min/km</span>";

        const averageSpeed = hours > 0 ? distanceKm / hours : 0;

        speedElement.innerHTML =
            averageSpeed.toFixed(1) + " <span>km/h</span>";

    } else {

        paceElement.innerHTML = "-- <span>min/km</span>";
        speedElement.innerHTML = "0.0 <span>km/h</span>";

    }
}

// ==========================================
// WORKOUT TIMER
// ==========================================

function startTimer() {

    if (timerInterval !== null) {
        clearInterval(timerInterval);
    }

    startTime = Date.now() - elapsedTime * 1000;

    timerInterval = setInterval(function() {

        elapsedTime = Math.floor((Date.now() - startTime) / 1000);

        updateStatistics();

    }, 1000);
}

function stopTimer() {

    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ==========================================
// GPS SUCCESS
// ==========================================

function gpsSuccess(position) {

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy = position.coords.accuracy;

    gpsCoordinates.textContent =
        "Latitude: " + latitude.toFixed(6) +
        " | Longitude: " + longitude.toFixed(6);

    gpsStatus.textContent =
        "GPS connected | Accuracy: " + Math.round(accuracy) + " m";

    if (!isRunning || isPaused) {
        return;
    }

    if (!Number.isFinite(accuracy) || accuracy > 30) {
        gpsStatus.textContent = "GPS signal weak | Waiting for better accuracy";
        return;
    }

    const currentPosition = {
        latitude: latitude,
        longitude: longitude
    };

    if (previousPosition !== null) {

        const distance = calculateDistance(
            previousPosition.latitude,
            previousPosition.longitude,
            currentPosition.latitude,
            currentPosition.longitude
        );

        if (distance >= 3 && distance <= 100) {

            totalDistance += distance;

            updateStatistics();

        }
    }

    previousPosition = currentPosition;
}

// ==========================================
// GPS ERROR
// ==========================================

function gpsError(error) {

    let message = "GPS error";

    if (error.code === 1) {
        message = "Location permission denied";
    } else if (error.code === 2) {
        message = "GPS position unavailable";
    } else if (error.code === 3) {
        message = "GPS request timed out";
    }

    gpsStatus.textContent = message;
}

// ==========================================
// START RUNNING
// ==========================================

startButton.addEventListener("click", function() {

    if (!navigator.geolocation) {
        alert("Your browser does not support GPS tracking.");
        return;
    }

    if (!window.isSecureContext) {
        alert("GPS requires HTTPS or localhost.");
        return;
    }

    totalDistance = 0;
    elapsedTime = 0;
    previousPosition = null;

    updateStatistics();

    isRunning = true;
    isPaused = false;

    gpsStatus.textContent = "Searching for GPS signal...";

    startButton.disabled = true;
    pauseButton.disabled = false;
    resumeButton.disabled = true;
    finishButton.disabled = false;

    startTimer();

    watchId = navigator.geolocation.watchPosition(
        gpsSuccess,
        gpsError,
        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 15000
        }
    );

});

// ==========================================
// PAUSE RUNNING
// ==========================================

pauseButton.addEventListener("click", function() {

    if (!isRunning || isPaused) return;

    isPaused = true;

    stopTimer();

    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }

    pauseButton.disabled = true;
    resumeButton.disabled = false;

    gpsStatus.textContent = "Workout paused";

});

// ==========================================
// RESUME RUNNING
// ==========================================

resumeButton.addEventListener("click", function() {

    if (!isRunning || !isPaused) return;

    isPaused = false;
    previousPosition = null;

    resumeButton.disabled = true;
    pauseButton.disabled = false;

    gpsStatus.textContent = "Reconnecting GPS...";

    startTimer();

    watchId = navigator.geolocation.watchPosition(
        gpsSuccess,
        gpsError,
        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 15000
        }
    );

});

// ==========================================
// SAVE WORKOUT TO BACKEND
// ==========================================

async function saveWorkout() {

    const savedUser = sessionStorage.getItem("smartfitCurrentUser");

    if (!savedUser) {
        throw new Error("Please log in again before saving your workout.");
    }

    const currentUser = JSON.parse(savedUser);

    if (!currentUser.userId) {
        throw new Error("User information is missing. Please log in again.");
    }

    const workoutData = {
        userId: Number(currentUser.userId),
        sportType: "RUNNING",
        distanceMeters: Number(totalDistance.toFixed(2)),
        durationSeconds: elapsedTime
    };

    const response = await fetch(
        "http://localhost:8081/api/activities",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(workoutData)
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Unable to save workout.");
    }

    return data;
}

// ==========================================
// FINISH RUNNING AND SAVE WORKOUT
// ==========================================

finishButton.addEventListener("click", async function() {

    if (!isRunning) return;

    if (!confirm("Are you sure you want to finish this workout?")) {
        return;
    }

    isRunning = false;
    isPaused = false;

    stopTimer();

    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }

    pauseButton.disabled = true;
    resumeButton.disabled = true;
    finishButton.disabled = true;
    startButton.disabled = true;

    gpsStatus.textContent = "Saving your workout...";

    try {

        const result = await saveWorkout();

        gpsStatus.textContent = "Workout saved successfully!";

        alert(
            "Running completed and saved!\n\n" +
            "Distance: " + (totalDistance / 1000).toFixed(2) + " km\n" +
            "Duration: " + formatTime(elapsedTime) + "\n\n" +
            result.message
        );

    } catch (error) {

        gpsStatus.textContent = "Workout could not be saved.";

        alert(
            "Workout tracking finished, but saving failed:\n" +
            error.message
        );

    } finally {

        startButton.disabled = false;

    }

});
