const firebaseConfig = {
    apiKey: "AIzaSyC_JAXRxMhdSAHMhdK_b28g2nwe93TpYoo",
    authDomain: "pemantuan-ruangan.firebaseapp.com",
    databaseURL: "https://pemantuan-ruangan-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "pemantuan-ruangan",
    storageBucket: "pemantuan-ruangan.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();

const temperatureEl = document.getElementById('temperature');
const humidityEl = document.getElementById('humidity');
const lightStatusEl = document.getElementById('lightStatus');
const lightValueEl = document.getElementById('lightValue');
const airQualityEl = document.getElementById('airQuality');
const gasValueEl = document.getElementById('gasValue');
const airQualityHeader = document.getElementById('airQualityHeader');
const overallStatusEl = document.getElementById('overallStatus');
const deviceIdEl = document.getElementById('deviceId');
const deviceNameEl = document.getElementById('deviceName');
const lastUpdateEl = document.getElementById('lastUpdate');
const sensorVersionEl = document.getElementById('sensorVersion');
const ldrDigitalEl = document.getElementById('ldrDigital');
const ldrAnalogEl = document.getElementById('ldrAnalog');
const mq2DigitalEl = document.getElementById('mq2Digital');
const mq2AnalogEl = document.getElementById('mq2Analog');
const dataLogEl = document.getElementById('dataLog');

let lastData = null;

function updateTemperature(temp) {
    temperatureEl.textContent = temp;
}

function updateHumidity(hum) {
    humidityEl.textContent = hum;
}

function updateLight(data) {
    lightStatusEl.textContent = data.ldr_status === 'terang' ? 'TERANG' : 'GELAP';
    lightValueEl.textContent = `Analog: ${data.ldr_analog}`;
    
    const lightCard = lightStatusEl.closest('.card');
    const header = lightCard.querySelector('.card-header');
    header.classList.remove('status-terang', 'status-gelap', 'bg-warning');
    header.classList.add(data.ldr_status === 'terang' ? 'status-terang' : 'status-gelap');
}

function updateAirQuality(data) {
    const dangerLevel = data.danger_level || 'aman';
    airQualityEl.textContent = dangerLevel === 'bahaya' ? 'BAHAYA' : 'AMAN';
    gasValueEl.textContent = `Analog: ${data.mq2_analog}`;
    
    airQualityHeader.classList.remove('status-bahaya', 'status-aman');
    airQualityHeader.classList.add(dangerLevel === 'bahaya' ? 'status-bahaya' : 'status-aman');
}

function updateOverallStatus(data) {
    const dangerLevel = data.danger_level || 'aman';
    let status = "AMAN";
    
    if (dangerLevel === 'bahaya') {
        status = "BAHAYA";
    } else if (dangerLevel === 'error') {
        status = "ERROR";
    }
    
    overallStatusEl.textContent = status;
    
    overallStatusEl.className = 'display-4 status-change';
    if (status === 'BAHAYA') {
        overallStatusEl.classList.add('text-danger');
    } else if (status === 'ERROR') {
        overallStatusEl.classList.add('text-secondary');
    } else {
        overallStatusEl.classList.add('text-success');
    }
}

function updateDeviceInfo(data) {
    deviceIdEl.textContent = data.device_id || '--';
    deviceNameEl.textContent = data.device_name || '--';
    sensorVersionEl.textContent = data.sensor_version || '--';
    
    const now = new Date();
    lastUpdateEl.textContent = now.toLocaleString('id-ID');
}

function updateSensorData(data) {
    ldrDigitalEl.textContent = data.ldr_digital !== undefined ? data.ldr_digital : '--';
    ldrAnalogEl.textContent = data.ldr_analog !== undefined ? data.ldr_analog : '--';
    mq2DigitalEl.textContent = data.mq2_digital !== undefined ? data.mq2_digital : '--';
    mq2AnalogEl.textContent = data.mq2_analog !== undefined ? data.mq2_analog : '--';
}

function addDataLog(data) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID');
    
    const logItem = document.createElement('div');
    logItem.className = 'log-item';
    
    const dangerLevel = data.danger_level || 'aman';
    const lightStatus = data.ldr_status === 'terang' ? 'TERANG' : 'GELAP';
    
    logItem.innerHTML = `
        <span class="text-muted">[${timeStr}]</span>
        Suhu: ${data.temperature}°C, 
        Kelembaban: ${data.humidity}%, 
        Cahaya: <span class="${data.ldr_status === 'terang' ? 'text-warning' : 'text-secondary'}">${lightStatus}</span>, 
        Udara: <span class="${dangerLevel === 'bahaya' ? 'text-danger' : 'text-success'}">${dangerLevel === 'bahaya' ? 'BAHAYA' : 'AMAN'}</span>
    `;
    
    dataLogEl.prepend(logItem);
    
    const logs = dataLogEl.querySelectorAll('.log-item');
    if (logs.length > 10) {
        logs[logs.length - 1].remove();
    }
}

function processNewData(data) {
    if (!data) {
        console.log("No data received");
        return;
    }
    
    console.log("New data received:", data);
    lastData = data;
    
    updateTemperature(data.temperature || 0);
    updateHumidity(data.humidity || 0);
    updateLight(data);
    updateAirQuality(data);
    updateOverallStatus(data);
    updateDeviceInfo(data);
    updateSensorData(data);
    addDataLog(data);
}

function startFirebaseListener() {
    const sensorsRef = firebase.database().ref('sensors');
    
    sensorsRef.limitToLast(1).on('child_added', (snapshot) => {
        const data = snapshot.val();
        console.log("Firebase data received:", data);
        processNewData(data);
    });
    
    sensorsRef.limitToLast(1).on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const lastKey = Object.keys(data).pop();
            processNewData(data[lastKey]);
        }
    });
    
    sensorsRef.on('error', (error) => {
        console.error("Firebase error:", error);
        dataLogEl.innerHTML = `<p class="text-center text-danger">Error: ${error.message}</p>`;
    });
}

function checkFirebaseConnection() {
    const testRef = firebase.database().ref('.info/connected');
    testRef.on('value', (snapshot) => {
        if (snapshot.val() === true) {
            console.log("Connected to Firebase");
            dataLogEl.innerHTML = '<p class="text-center text-success">✔ Terhubung ke Firebase. Menunggu data...</p>';
        } else {
            console.log("Disconnected from Firebase");
            dataLogEl.innerHTML = '<p class="text-center text-warning">✗ Tidak terhubung ke Firebase</p>';
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    console.log("Monitoring system initialized");
    
    checkFirebaseConnection();
    startFirebaseListener();
    
    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'btn btn-primary btn-sm mt-2';
    refreshBtn.textContent = 'Refresh Data';
    refreshBtn.onclick = function() {
        if (lastData) {
            processNewData(lastData);
            alert('Data refreshed!');
        }
    };
    
    const footer = document.querySelector('footer');
    footer.parentNode.insertBefore(refreshBtn, footer);
});