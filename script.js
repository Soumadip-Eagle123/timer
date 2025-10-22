// --- Utility Functions ---

/**
 * Robustly converts HH:MM:SS or MM:SS format to total seconds.
 */
function timeStringToSeconds(timeString) {
    // Robust parsing: handles H:M:S, M:S, or just S
    const parts = timeString.split(':').map(part => parseInt(part.trim()) || 0).reverse();
    let totalSeconds = 0;
    
    // parts[0] is Seconds (SS)
    totalSeconds += parts[0] || 0;
    
    // parts[1] is Minutes (MM)
    if (parts.length > 1) {
        totalSeconds += (parts[1] || 0) * 60;
    }
    
    // parts[2] is Hours (HH)
    if (parts.length > 2) {
        totalSeconds += (parts[2] || 0) * 3600;
    }
    
    return totalSeconds;
}

/**
 * Converts total seconds to HH:MM:SS format.
 */
function secondsToTimeString(totalSeconds) {
    totalSeconds = Math.max(0, totalSeconds);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = num => String(num).padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

// --- DOM Element References ---
const taskInputs = [
    document.getElementById('task1Time'),
    document.getElementById('task2Time'),
    document.getElementById('task3Time')
];

const taskDisplays = [
    document.getElementById('task1Display'),
    document.getElementById('task2Display'),
    document.getElementById('task3Display')
];

const taskControlButtons = [
    document.getElementById('task1Control'),
    document.getElementById('task2Control'),
    document.getElementById('task3Control')
];

const megaDisplay = document.getElementById('megaTimeDisplay');
const resetButton = document.getElementById('resetButton');
const updateTimesButton = document.getElementById('updateTimesButton');


// --- Timer State Variables ---
let taskIntervalIds = [null, null, null]; // To store interval IDs for each task
let megaIntervalId = null; // For the Mega Clock
let initialTaskTimes = [];
let currentTaskTimes = [];
let initialMegaTime = 0;
let currentMegaTime = 0;
let isTaskRunning = [false, false, false]; // Tracks which of the 3 tasks is active


// --- Display Update Functions (Simple Digital) ---

function updateTaskDisplay(index) {
    taskDisplays[index].textContent = secondsToTimeString(currentTaskTimes[index]);
    if (currentTaskTimes[index] <= 0) {
        taskDisplays[index].style.color = 'red';
    } else {
        taskDisplays[index].style.color = 'green';
    }
}

function updateMegaDisplay() {
    megaDisplay.textContent = secondsToTimeString(currentMegaTime);
    if (currentMegaTime <= 0) {
        megaDisplay.style.color = 'red';
    } else {
        megaDisplay.style.color = 'blue';
    }
}


// --- Mega Clock Control Logic ---

function startMegaTimer() {
    // Start the Mega Timer only if it's not already running AND there is time left
    if (megaIntervalId === null && currentMegaTime > 0) {
        megaIntervalId = setInterval(() => {
            if (currentMegaTime > 0) {
                // Only decrement currentMegaTime if any individual task is running
                if (isTaskRunning.some(status => status === true)) {
                    currentMegaTime--;
                }
                updateMegaDisplay(); // Always update Mega Clock
            } else {
                clearInterval(megaIntervalId);
                megaIntervalId = null;
                updateMegaDisplay(); 
                stopAndAlert();
            }
        }, 1000);
    }
}

function stopMegaTimer() {
    // Stop the Mega Timer only if ALL individual tasks are paused
    const anyTaskRunning = isTaskRunning.some(status => status === true);
    
    if (!anyTaskRunning) {
        clearInterval(megaIntervalId);
        megaIntervalId = null;
    }
}

// --- Individual Task Control Logic ---

function toggleTimer(index) {
    const button = taskControlButtons[index];

    if (isTaskRunning[index]) {
        // --- PAUSE ---
        clearInterval(taskIntervalIds[index]);
        taskIntervalIds[index] = null;
        isTaskRunning[index] = false;
        
        button.textContent = `Resume Task ${index + 1}`;
        button.style.backgroundColor = '#ffc107'; // Yellow
        
        stopMegaTimer(); // Check if Mega Timer should stop
        
    } else {
        // --- START / RESUME ---
        if (currentTaskTimes[index] <= 0) return; // Cannot start a finished task
        
        isTaskRunning[index] = true;
        
        taskIntervalIds[index] = setInterval(() => {
            if (currentTaskTimes[index] > 0) {
                currentTaskTimes[index]--;
                updateTaskDisplay(index);
            } else {
                // Task finished
                clearInterval(taskIntervalIds[index]);
                taskIntervalIds[index] = null;
                isTaskRunning[index] = false;
                
                button.textContent = `Task ${index + 1} Done!`;
                button.disabled = true;
                button.style.backgroundColor = '#6c757d'; // Gray
                
                updateTaskDisplay(index); // Final draw
                stopMegaTimer(); // Check if Mega Timer should stop
            }
        }, 1000);
        
        button.textContent = `Pause Task ${index + 1}`;
        button.style.backgroundColor = '#007bff'; // Blue
        
        startMegaTimer(); // Ensure Mega Timer is running
    }
}

// --- Initialization and Reset Functions ---

function initializeTimers() {
    // 1. Get initial times and calculate Mega Time
    initialTaskTimes = taskInputs.map(input => timeStringToSeconds(input.value));
    currentTaskTimes = [...initialTaskTimes];
    initialMegaTime = initialTaskTimes.reduce((sum, time) => sum + time, 0);
    currentMegaTime = initialMegaTime;
    
    // 2. Stop all running intervals
    taskIntervalIds.forEach(clearInterval);
    clearInterval(megaIntervalId);
    taskIntervalIds = [null, null, null];
    megaIntervalId = null;
    isTaskRunning = [false, false, false];

    // 3. Update all displays
    for (let i = 0; i < 3; i++) {
        updateTaskDisplay(i);
    }
    updateMegaDisplay();
    
    // 4. Update button states
    taskInputs.forEach(input => input.disabled = false);
    
    // Control buttons setup
    taskControlButtons.forEach((button, index) => {
        button.disabled = currentTaskTimes[index] <= 0;
        button.textContent = `Start Task ${index + 1}`;
        button.style.backgroundColor = '#28a745'; // Green
        
        // Re-assign click handler
        // Check to make sure we don't accidentally add the handler multiple times
        button.onclick = null; 
        button.onclick = () => toggleTimer(index); 
    });
}

function stopAndAlert() {
    // All tasks and Mega Timer have completed
    taskControlButtons.forEach(button => {
        button.textContent = "DONE! 🎉";
        button.disabled = true;
    });
    
    alert("All tasks and total day time have expired!");
}

function resetTimers() {
    initializeTimers();
}

function updateTimes() {
    // Stop all timers first to safely update state
    taskIntervalIds.forEach(clearInterval);
    clearInterval(megaIntervalId);
    
    // Re-initialize to pull fresh values from the input fields
    initializeTimers();
    alert("Timers updated and reset!");
}

// --- Event Listeners and Initialization ---

resetButton.addEventListener('click', resetTimers);
updateTimesButton.addEventListener('click', updateTimes);

// Initialize on page load
document.addEventListener('DOMContentLoaded', initializeTimers);