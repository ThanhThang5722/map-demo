# VN Map (Google Maps + GeoJSON)

Simple single-page website that renders your **custom GeoJSON** on **Google Maps**.

## Setup

1. Get a Google Maps API key and enable **Maps JavaScript API**:
   - `https://developers.google.com/maps/documentation/javascript/get-api-key`
2. Open `index.html` and replace:
   - `YOUR_GOOGLE_MAPS_API_KEY`
3. Run a local server (recommended):

```bash
python -m http.server 5173
```

Then open:
- `http://localhost:5173`

## Use

- **Upload** a `.geojson` / `.json` file (it loads into the editor)
- Or **paste** GeoJSON into the text area
- Click **Load on map**
- Click a feature on the map to inspect its properties

## GeoJSON accepted

- `FeatureCollection`
- `Feature`
- Geometry objects (e.g. `Point`, `Polygon`) — these will be wrapped into a `Feature`



