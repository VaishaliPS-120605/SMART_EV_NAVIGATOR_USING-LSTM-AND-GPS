import { type UserLocation } from "@/lib/types";

export const DEFAULT_USER_LOCATION: UserLocation = {
  latitude: 11.341,
  longitude: 77.7172,
};

const LOCATION_STORAGE_KEY = "evcharge:last-known-location";

export function loadStoredUserLocation(): UserLocation {
  if (typeof window === "undefined") {
    return DEFAULT_USER_LOCATION;
  }

  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_LOCATION;

    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.latitude === "number" &&
      typeof parsed?.longitude === "number" &&
      Number.isFinite(parsed.latitude) &&
      Number.isFinite(parsed.longitude)
    ) {
      return parsed;
    }
  } catch {
    // ignore malformed cached values
  }

  return DEFAULT_USER_LOCATION;
}

export function saveStoredUserLocation(location: UserLocation) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
  } catch {
    // ignore storage errors
  }
}

function getCurrentPosition(options: PositionOptions): Promise<UserLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => reject(error),
      options,
    );
  });
}

export function getGeolocationErrorMessage(error: unknown): string {
  if (typeof error === "object" && error && "code" in error) {
    switch ((error as GeolocationPositionError).code) {
      case 1:
        return "Location permission is blocked. Please allow location access in your browser settings.";
      case 2:
        return "Current position couldn't be determined. Check your GPS, Wi-Fi, or network connection.";
      case 3:
        return "Location request timed out. Please try again.";
      default:
        break;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to access your current location right now.";
}

export async function requestUserLocation(): Promise<UserLocation> {
  try {
    const preciseLocation = await getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 10000,
    });
    saveStoredUserLocation(preciseLocation);
    return preciseLocation;
  } catch {
    const fallbackLocation = await getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 20000,
      maximumAge: 300000,
    });
    saveStoredUserLocation(fallbackLocation);
    return fallbackLocation;
  }
}
