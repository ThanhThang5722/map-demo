// ===============================
// 1. Khởi tạo map
// ===============================
const map = L.map("map", {
    minZoom: 6,
    maxZoom: 12,
    zoomSnap: 1,   // chỉ nhảy 8 → 10 → 12
    zoomDelta: 3,
    zoomControl: true,
    attributionControl: false,
    preferCanvas: true // RẤT QUAN TRỌNG
}).setView([16.047079, 108.206231], 6); // Việt Nam ngay giữa map

// ===============================
// 2. OpenStreetMap tile
// ===============================
/*L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 13,
    attribution: 'Tiles &copy; Esri',
    updateWhenIdle: false, // Tải liên tục khi đang kéo thay vì đợi dừng lại mới tải
    updateWhenZooming: true, 
    keepBuffer: 10,
    detectRetina: false
}).addTo(map);*/
// ===============================
// 3. Layer group cho Areas
// ===============================
const areasGroup = L.layerGroup();

// ===============================
// 4. Load danh sách file areas
// ===============================
let isFirstLayer = true;

fetch("data/index.json")
    .then(res => res.json())
    .then(files => {
        files.forEach((file, index) => {
            loadGeoJSONFile(file, index);
        });
    })
    .catch(err => console.error("Không load được index.json", err));


// ===============================
// 5. Custom Style
// ===============================
function defaultStyle(color) {
    return {
        fontSize: "8px",
        color: color,
        weight: 2,
        fillOpacity: 0.4
    };
}

function hoverStyle() {
    return {
        fontSize: "8px",
        weight: 4,
        color: "#f39c12",
        fillOpacity: 0.6
    };
}

const NotVisitedColor = "#e74c3c";
const VisitedColor = "#3498db";

// ===============================
// 8. Arrow Marker
// ===============================
const annotationLayer = L.layerGroup();

function createArrowIcon(color = "#e74c3c") {
    return L.divIcon({
        className: "arrow-marker",
        html: `<div style="border-top-color:${color}"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 20]
    });
}

function showAnnotationPanel(props) {
    const panel = document.getElementById("annotation-panel");

    panel.innerHTML = `
        <h3>${props.name}</h3>
        <p>Loại: ${props.type}</p>
        <p>ID: ${props.id}</p>
    `;

    panel.classList.remove("hidden");
}

let activeAnnotation = null;
function onAnnotationClick(feature, layer) {

    if (activeAnnotation) {
        activeAnnotation.setOpacity(1);
    }
    layer.setOpacity(0.6);
    activeAnnotation = layer;
    showAnnotationPanel(feature.properties);
}


fetch("data/annotations.geojson")
    .then(res => res.json())
    .then(data => {
        L.geoJSON(data, {
            pointToLayer: (feature, latlng) =>
                L.marker(latlng, {
                    icon: createArrowIcon(feature.properties.color)
                }),

            onEachFeature: (feature, layer) => {
                layer.on("click", () => {
                    onAnnotationClick(feature, layer);
                });
            }
        }).addTo(annotationLayer);

        annotationLayer.addTo(map);
    });

// ===============================
// 6. Hàm load từng GeoJSON
// ===============================
const tinhLayer = L.layerGroup();      // polygon tỉnh
const xaLayer = L.layerGroup();        // polygon xã
const tinhLabelLayer = L.layerGroup(); // label tỉnh
const xaLabelLayer = L.layerGroup();

function getLabelByZoom(feature) {
    const zoom = map.getZoom();

    // Zoom lớn → xã
    if (zoom >= 12 && feature.properties?.ten_xa) {
        return feature.properties.ten_xa;
    }

    // Zoom nhỏ → tỉnh (Set kiểm soát)
    else if (feature.properties?.ten_tinh) {
        const tenTinh = feature.properties.ten_tinh;
        if (!visibleTinhLabels.has(tenTinh)) {
            visibleTinhLabels.add(tenTinh);
            return tenTinh;
        }
    }

    return null;
}
let vistedTinh = ['TP. Hồ Chí Minh', 'Gia Lai', 'Đắk Lắk', 'Vĩnh Long']; // Gọi API Thay vì hardcode
function getColor(ten_tinh) {
    
    if (vistedTinh.includes(ten_tinh)) {
        return "#3498db";
    }
    return "#000000";
}
function getOpacity(ten_xa) {
    console.log(ten_xa)
    if (ten_xa !== undefined ) {
        return 0.2;
    }
    return 0.4;
}
function updateByZoom() {
    console.log("call updateByZoom");
    const z = map.getZoom();

    map.removeLayer(xaLayer);
    map.removeLayer(xaLabelLayer);
    map.removeLayer(tinhLayer);
    map.removeLayer(tinhLabelLayer);
    if (z >= 12) {
        console.log("Xã");
        map.addLayer(xaLayer);
        map.addLayer(xaLabelLayer);
    } else {
        console.log("Tỉnh");
        map.addLayer(tinhLayer);
        map.addLayer(tinhLabelLayer);
    }
}

const canvasRenderer = L.canvas();
function loadGeoJSONFile(fileName, index) {

    fetch(`data/${fileName}`)
        .then(res => res.json())
        .then(data => {
            const geojsonLayer = L.geoJSON(data, {
                renderer: canvasRenderer,
                style: {
                    fontSize: "8px",
                    color: getColor(data.features[0].properties.ten_tinh),
                    //color: colors[index % colors.length],
                    weight: 2,
                    fillOpacity: getOpacity(data.features[0].properties.ten_xa)
                },
                onEachFeature: (feature, layer) => {
                    if((feature.properties?.ten_xa === undefined)) {
                        tinhLayer.addLayer(layer);

                        const center = layer.getBounds().getCenter();

                        /*L.marker(center, {
                            interactive: false,
                            icon: L.divIcon({
                                className: "area-label area-tinh",
                                html: feature.properties?.ten_tinh
                            })
                        }).addTo(tinhLabelLayer);*/
                        layer.bindTooltip(feature.properties.ten_tinh, {
                            permanent: true,
                            direction: "center",
                            className: "area-label area-tinh"
                        });

                        tinhLabelLayer.addLayer(layer);

                    }
                    // ===== Label xã (bind 1 lần) =====
                    else {
                        layer.bindTooltip(feature.properties.ten_xa, {
                            permanent: true,
                            direction: "center",
                            className: "area-label area-xa"
                        });

                        xaLabelLayer.addLayer(layer);
                    }
                    
                                      
                    // ===== Hover highlight =====
                    layer.on({
                        mouseover: (e) => {
                            const target = e.target;
                            target.setStyle(hoverStyle());
                            target.bringToFront();
                            ten = target.feature.properties.ten_xa ? target.feature.properties.ten_xa : target.feature.properties.ten_tinh;
                            //console.log(ten);
                            //map.fitBounds(target.getBounds(), { padding: [20, 20] });
                        },
                        mouseout: (e) => {
                            geojsonLayer.resetStyle(e.target);
                        }
                    });
                }
            }).addTo(areasGroup);

            // Zoom theo dữ liệu (chỉ zoom 1 lần)
            /*if (isFirstLayer) {
                map.fitBounds(layer.getBounds());
                isFirstLayer = false;
            }*/
        })
        .catch(err => console.error(`Lỗi load ${fileName}`, err));
}

// ===============================
// 7. Control bật/tắt Areas
// ===============================
map.on("zoomend", updateByZoom);
map.whenReady(() => {
    updateByZoom();
});
L.control.layers(null, { "Areas": areasGroup }).addTo(map);