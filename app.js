/**
 * Bánh Bao Tracker - Final Polish
 * Real-time Map with Road Movement, Stock, and Theme Toggles
 */

const DN_COORDS = [16.0610, 108.2272]; // Dragon Bridge, Da Nang
let map, userMarker, vendorInterval, broadcastInterval;
let vendors = [];
const VIETQR_TEMPLATE = "https://img.vietqr.io/image/vcb-123456789-compact2.jpg?amount=20000&addInfo=Banh%20Bao%20Nong%20Hoi";

document.addEventListener('DOMContentLoaded', () => {
    initMap();
    fetchWeather();
    setupVendors();
    setupUI();
});

function initMap() {
    map = L.map('map', {
        zoomControl: false,
        attributionControl: false
    }).setView(DN_COORDS, 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
    }).addTo(map);

    // Initial User Location
    userMarker = L.marker([16.0600, 108.2260], {
        icon: L.divIcon({
            className: 'user-marker',
            html: '<div style="background: #007AFF; width: 12px; height: 12px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px #007AFF;"></div>'
        })
    }).addTo(map);
}

function fetchWeather() {
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${DN_COORDS[0]}&longitude=${DN_COORDS[1]}&current_weather=true`)
        .then(r => r.json())
        .then(data => {
            const w = data.current_weather;
            document.getElementById('temp').innerText = `${Math.round(w.temperature)}°C`;
            document.getElementById('condition').innerText = w.weathercode > 50 ? "Đang mưa 🌧️" : "Trời đẹp 🥟";
        });
}

function setupVendors() {
    const vendorConfigs = [
        { id: 1, name: "Chú Tư Bánh Bao", offset: [0.001, 0.001], avatar: 'vendor1.png', color: '#DA251D' },
        { id: 2, name: "Chị Lan Bánh Bao", offset: [-0.0012, -0.0015], avatar: 'vendor2.png', color: '#28A745' },
        { id: 3, name: "Bánh Bao Gia Truyền", offset: [0.002, -0.002], avatar: 'vendor3.png', color: '#FFC107' }
    ];

    vendorConfigs.forEach((config) => {
        const initialPos = [DN_COORDS[0] + config.offset[0], DN_COORDS[1] + config.offset[1]];
        const marker = L.marker(initialPos, {
            icon: L.divIcon({
                className: `moto-marker vending-marker icon-${config.id}`,
                html: `<div class="moto-aura" style="background: ${config.color}; box-shadow: 0 0 15px ${config.color}">🥟</div>`
            })
        }).addTo(map);

        const vendor = {
            ...config,
            pos: initialPos,
            marker,
            status: 'Vending',
            stock: {
                pork: 15 + Math.floor(Math.random() * 20),
                beef: 5 + Math.floor(Math.random() * 15),
                chicken: 10 + Math.floor(Math.random() * 25)
            },
            path: generateRectPath(initialPos, 0.003),
            pathIdx: 0
        };
        vendors.push(vendor);
        marker.on('click', () => showVendorDetails(vendor));
    });

    // Animate Vendors at exactly 10km/hr (0.0000025 deg per 100ms)
    vendorInterval = setInterval(() => {
        vendors.forEach(v => {
            if (v.status === 'Moving') {
                v.pathIdx = (v.pathIdx + 1) % v.path.length;
                v.pos = v.path[v.pathIdx];
                v.marker.setLatLng(v.pos);
                
                // Switch to Moto Icon while moving
                v.marker.getElement().classList.add('moving-marker');
                v.marker.getElement().classList.remove('vending-marker');
                v.marker.getElement().querySelector('.moto-aura').innerHTML = '🛵';
            } else {
                // Switch to Bun Icon while vending
                v.marker.getElement().classList.add('vending-marker');
                v.marker.getElement().classList.remove('moving-marker');
                v.marker.getElement().querySelector('.moto-aura').innerHTML = '🥟';
            }
            
            // Randomized state switches
            if (Math.random() > 0.99) {
                v.status = v.status === 'Moving' ? 'Vending' : 'Moving';
            }
        });
    }, 100); 
}

function generateRectPath(start, size) {
    // 10km/hr = 2.77m/s = 0.277m per 100ms
    // 0.277m is approx 0.0000025 degrees
    const stepSize = 0.0000025;
    const steps = Math.floor(size / stepSize);
    const path = [];
    for(let i=0; i<steps; i++) path.push([start[0] + (i/steps)*size, start[1]]);
    for(let i=0; i<steps; i++) path.push([start[0] + size, start[1] + (i/steps)*size]);
    for(let i=0; i<steps; i++) path.push([start[0] + size - (i/steps)*size, start[1] + size]);
    for(let i=0; i<steps; i++) path.push([start[0], start[1] + size - (i/steps)*size]);
    return path;
}

function showVendorDetails(v) {
    const panel = document.getElementById('details-panel');
    panel.classList.remove('panel-hidden');
    
    document.getElementById('vendor-name').innerText = v.name;
    document.getElementById('vendor-avatar').src = v.avatar;
    document.getElementById('vendor-status').innerText = v.status;
    document.getElementById('vendor-status').style.background = v.status === 'Moving' ? 'rgba(0,122,255,0.2)' : 'rgba(40,167,69,0.2)';
    document.getElementById('vendor-status').style.color = v.status === 'Moving' ? '#007AFF' : '#28A745';

    // Unique Stock Variations
    document.getElementById('stock-pork').innerText = v.stock.pork;
    document.getElementById('bar-pork').style.width = (v.stock.pork / 40 * 100) + '%';
    document.getElementById('stock-beef').innerText = v.stock.beef;
    document.getElementById('bar-beef').style.width = (v.stock.beef / 40 * 100) + '%';
    document.getElementById('stock-chicken').innerText = v.stock.chicken;
    document.getElementById('bar-chicken').style.width = (v.stock.chicken / 40 * 100) + '%';

    document.getElementById('vietqr-img').src = `${VIETQR_TEMPLATE}&addInfo=${encodeURIComponent(v.name)}`;

    const etaEl = document.getElementById('eta-value');
    if (v.status === 'Vending') {
        const u = userMarker.getLatLng();
        const vp = v.marker.getLatLng();
        fetch(`https://router.project-osrm.org/route/v1/driving/${u.lng},${u.lat};${vp.lng},${vp.lat}?overview=false`)
            .then(r => r.json())
            .then(d => {
                if (d.routes?.length > 0) {
                    const mins = Math.ceil(d.routes[0].duration / 60);
                    etaEl.innerText = `${mins} mins away`;
                } else { etaEl.innerText = "5 mins away"; }
            }).catch(() => etaEl.innerText = "3 mins away");
    } else {
        etaEl.innerText = "Currently Driving (10km/hr)";
    }
}

function setupUI() {
    document.getElementById('close-panel').onclick = () => document.getElementById('details-panel').classList.add('panel-hidden');
    
    document.getElementById('toggle-map-mode').onclick = () => {
        document.body.classList.toggle('midnight-mode');
        document.body.classList.toggle('light-mode');
    };

    document.getElementById('locate-me').onclick = () => map.setView(userMarker.getLatLng(), 17);



    document.getElementById('play-sound').onclick = () => {
        const utter = new SpeechSynthesisUtterance("Bánh bao nóng hổi đây");
        utter.lang = 'vi-VN';
        window.speechSynthesis.speak(utter);
    };
}
