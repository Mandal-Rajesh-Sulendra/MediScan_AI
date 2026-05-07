# Pharmacy Locator Integration Guide

This document explains how the **Pharmacy Locator** feature was integrated into the MediScan AI application to help users find medical stores immediately after their prescription analysis.

## 1. Feature Overview
The Pharmacy Locator uses the user's current GPS coordinates to find nearby medical stores. It provides a seamless transition from "Understanding the prescription" to "Getting the medicine."

---

## 2. Core Logic (Geolocation)

The integration relies on the browser's native **Geolocation API** (`navigator.geolocation`). 

### Implementation:
We implemented a helper function `findNearbyPharmacies` that handles three scenarios:
1. **Permission Granted**: Fetches precise latitude/longitude.
2. **Permission Denied/Error**: Falls back to a general "near me" search.
3. **API Not Supported**: Falls back to a general search.

```javascript
const findNearbyPharmacies = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Success: Use precise coordinates
        const { latitude, longitude } = position.coords;
        window.open(
          `https://www.google.com/maps/search/pharmacy/@${latitude},${longitude},15z`, 
          '_blank'
        );
      }, 
      () => {
        // Fallback: Permission denied or error
        window.open(`https://www.google.com/maps/search/pharmacy+near+me`, '_blank');
      }
    );
  } else {
    // Fallback: Browser doesn't support geolocation
    window.open(`https://www.google.com/maps/search/pharmacy+near+me`, '_blank');
  }
};
```

---

## 3. UI Implementation

The feature is presented as a dedicated "Action Card" at the bottom of the analysis result page.

### Design Tokens:
*   **Icon**: `MapPin` from Lucide-React.
*   **Container**: White border-slate-100 rounded-3xl with shadow-sm.
*   **Button**: Gradient background (`from-teal-500 to-blue-500`) with hover effects and `active:scale-95` micro-interaction.

### React Component Snippet:
```jsx
{/* Pharmacy Locator Card */}
<div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
    <div className="flex items-center gap-4">
      <div className="bg-teal-100 p-4 rounded-2xl text-teal-600">
        <MapPin size={28} />
      </div>
      <div>
        <h4 className="text-xl font-bold text-slate-900">Find Nearby Pharmacies</h4>
        <p className="text-slate-500 text-sm">Locate the nearest medical stores to get your medicines.</p>
      </div>
    </div>
    
    <button 
      onClick={findNearbyPharmacies}
      className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600 text-white font-bold py-4 px-8 rounded-2xl shadow-lg transition-all active:scale-95"
    >
      <MapPin size={20} /> Open Pharmacy Locator
    </button>
  </div>
</div>
```

---

## 4. Key Integration Benefits
*   **Privacy-First**: No location data is stored on our servers; it is used purely within the browser to generate the Maps link.
*   **Zero Dependencies**: Uses native browser APIs and standard URL schemes, ensuring 100% reliability without extra API costs (like Google Places API billing).
*   **Instant Access**: Users get a real-time list of open pharmacies with ratings, directions, and contact numbers via Google Maps.
