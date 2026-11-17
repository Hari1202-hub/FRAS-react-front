import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PlaceAutocomplete from "./PlaceAutocomplete";
import { toast } from "@/hooks/use-toast";
import { BASEURL, TOKEN } from "../../app";



interface AssignLocationModalProps {
  project: any;
  isOpen: boolean;
  GOOGLE_MAPS_API_KEY: string;
  onClose: () => void;
  onSave: (projectId: number, location: string) => void;
}

export default function AssignLocationModal({
  project,
  isOpen,
  GOOGLE_MAPS_API_KEY,
  onClose,
  onSave,
}: AssignLocationModalProps) {
  console.log(GOOGLE_MAPS_API_KEY);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [address, setAddress] = useState("");
  const mapRef = useRef(null);
  const googleMap = useRef(null);
  const drawingManager = useRef(null);
  const currentPolygon = useRef(null);
  const existingPolygon = useRef(null);

  const countPoints = (value: string) =>
    String(value ?? "")
      .split(",")
      .filter((v) => v.trim() !== "" && !Number.isNaN(Number(v))).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const points = countPoints(latitude);
    if (points < 3 || points !== countPoints(longitude)) {
      toast({
        title: "Draw the geofence first",
        description: "Draw a polygon with at least 3 points on the map before saving.",
        variant: "destructive",
      });
      return;
    }
    onSave(project.guid, latitude, longitude, address);
    onClose();
  };

  // Keep the saved coordinates in step with a polygon's current vertices
  const syncCoordinatesFromPath = (path: any) => {
    let lat_coordinates = "";
    let lng_coordinates = "";
    for (let i = 0; i < path.getLength(); i++) {
      const point = path.getAt(i);
      lat_coordinates = lat_coordinates + point.lat() + ",";
      lng_coordinates = lng_coordinates + point.lng() + ",";
    }
    setLatitude(lat_coordinates);
    setLongitude(lng_coordinates);
  };

  const watchPolygonEdits = (polygon: any) => {
    const path = polygon.getPath();
    ["set_at", "insert_at", "remove_at"].forEach((eventName) =>
      window.google.maps.event.addListener(path, eventName, () =>
        syncCoordinatesFromPath(path),
      ),
    );
  };

  const handleRemoveLocationFromServer = async () => {
    if (!confirm("Are you sure you want to remove this location?")) return;

    try {
      const response = await fetch(`${BASEURL}remove-project-location`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOKEN()}`,
        },
        body: JSON.stringify({
          project_id: project.guid,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to remove location");
      }

      const res = await response.json();

      // ✅ Clear UI
      handleClearLocation();

      // ✅ SUCCESS TOAST
      toast({
        title: "Location Removed",
        description: "Project location has been removed successfully.",
        variant: "default",
      });
    } catch (error) {
      console.error("Remove location error:", error);

      // ❌ ERROR TOAST
      toast({
        title: "Error",
        description: "Failed to remove project location.",
        variant: "destructive",
      });
    }
  };

  const handleClearLocation = () => {
    // Remove newly drawn polygon
    if (currentPolygon.current) {
      currentPolygon.current.setMap(null);
      currentPolygon.current = null;
    }

    // Remove existing polygon
    if (existingPolygon.current) {
      existingPolygon.current.setMap(null);
      existingPolygon.current = null;
    }

    // Reset coordinates
    setLatitude("");
    setLongitude("");
    setAddress("");

    // Enable drawing again
    if (drawingManager.current) {
      drawingManager.current.setDrawingMode(
        window.google.maps.drawing.OverlayType.POLYGON,
      );
    }
  };

  const loadGoogleMapsAPI = (callback: Function) => {
    if (window.google && customElements.get("gmp-place-autocomplete")) {
      callback();
      return;
    }
    if (document.getElementById("google-maps-script")) {
      callback(); // If the script is already in the DOM but not loaded yet
      return;
    }

    const googleMapsScript = document.createElement("script");
    googleMapsScript.src =
      // Pinned to v3.64: DrawingManager was removed from the default channel in v3.65
      "https://maps.googleapis.com/maps/api/js?key=AIzaSyA3Dn22K37fJqtA5oU5wmRepaGzoOaDnk8&libraries=places,drawing&v=3.64";
    googleMapsScript.async = true;
    googleMapsScript.defer = true;

    googleMapsScript.onload = () => {
      if (!document.getElementById("google-maps-web-components")) {
        const componentScript = document.createElement("script");
        componentScript.id = "google-maps-web-components";
        componentScript.type = "module";
        componentScript.src =
          "https://unpkg.com/@googlemaps/extended-component-library/dist/index.min.js";
        componentScript.onload = () => {
          console.log("Google Maps Web Components loaded.");
          callback();
        };
        document.head.appendChild(componentScript);
      } else {
        callback();
      }
    };

    document.head.appendChild(googleMapsScript);
  };

  const initializeMap = (
    cur_lat = 13.090280396661807,
    cur_lng = 80.27594586748616,
  ) => {
    googleMap.current = new window.google.maps.Map(mapRef.current, {
      center: { lat: cur_lat, lng: cur_lng },
      zoom: 12,
      mapTypeControl: true, // Disable satellite and terrain control
      fullscreenControl: true, // Enable fullscreen control
    });

    // Enable clicking on the map to set a location
    googleMap.current.addListener("click", (event) => {
      const clickedLocation = event.latLng;

      // Add a marker on the map
      new window.google.maps.Marker({
        position: clickedLocation,
        map: googleMap.current,
      });

      setLatitude(clickedLocation.lat());
      setLongitude(clickedLocation.lng());
    });

    // Set up DrawingManager for Polygon only
    drawingManager.current = new window.google.maps.drawing.DrawingManager({
      drawingMode: window.google.maps.drawing.OverlayType.POLYGON,
      drawingControl: true,
      drawingControlOptions: {
        position: window.google.maps.ControlPosition.TOP_CENTER,
        drawingModes: ["polygon"],
      },
      polygonOptions: {
        fillColor: "#ff0000",
        fillOpacity: 0.3,
        strokeWeight: 2,
        clickable: true,
        editable: true,
        zIndex: 1,
      },
      map: googleMap.current,
    });

    // Event: when polygon is completed
    window.google.maps.event.addListener(
      drawingManager.current,
      "polygoncomplete",
      (polygon) => {
        if (currentPolygon.current) {
          currentPolygon.current.setMap(null);
        }
        if (existingPolygon.current) {
          existingPolygon.current.setMap(null);
        }
        currentPolygon.current = polygon;
        const path = polygon.getPath();
        const geocoder = new window.google.maps.Geocoder();

        syncCoordinatesFromPath(path);
        watchPolygonEdits(polygon);
        for (let i = 0; i < path.getLength(); i++) {
          const point = path.getAt(i);
          geocoder.geocode({ location: point }, (results, status) => {
            if (status === "OK" && results[0]) {
              setAddress(results[0].formatted_address);
              console.log(
                `Address for point ${i}:`,
                results[0].formatted_address,
              );
            } else {
              console.error(`Geocoder failed for point ${i}:`, status);
            }
          });
        }
      },
    );

    // Check if the project has a predefined polygon (optional)
    if (
      project &&
      project.project_lat_lng &&
      project.project_lat_lng.length > 0
    ) {
      const polygonCoords = project.project_lat_lng.map((coord: any) => ({
        lat: parseFloat(coord.latitude),
        lng: parseFloat(coord.longitude),
      }));
      if (existingPolygon.current) {
        existingPolygon.current.setMap(null);
      }

      // Draw the existing polygon on the map
      existingPolygon.current = new window.google.maps.Polygon({
        paths: polygonCoords,
        map: googleMap.current,
        fillColor: "#ff0000",
        fillOpacity: 0.3,
        strokeWeight: 2,
        clickable: true,
        editable: true,
        zIndex: 1,
      });
      watchPolygonEdits(existingPolygon.current);

      // Use LatLngBounds to fit the map view to the polygon
      const bounds = new window.google.maps.LatLngBounds();
      polygonCoords.forEach((coord) => {
        bounds.extend(new window.google.maps.LatLng(coord.lat, coord.lng));
      });

      googleMap.current.fitBounds(bounds);
    }
  };

  useEffect(() => {
    if (isOpen && project) {
      const latLng = project.project_lat_lng && project.project_lat_lng[0];
      const lat = latLng?.latitude
        ? parseFloat(latLng.latitude)
        : 13.090280396661807;
      const lng = latLng?.longitude
        ? parseFloat(latLng.longitude)
        : 80.27594586748616;
      if (latLng) {
        var lat_coordinates = "";
        var lng_coordinates = "";
        const latLngs = project.project_lat_lng || [];
        latLngs.map((proj: any) => {
          lat_coordinates = lat_coordinates + proj.latitude + ",";
          lng_coordinates = lng_coordinates + proj.longitude + ",";
        });
        setLatitude(lat_coordinates || "");
        setLongitude(lng_coordinates || "");

        loadGoogleMapsAPI(() => {
          setTimeout(() => {
            if (mapRef.current) {
              initializeMap(lat, lng);
            }
          }, 100);
        });
      } else {
        loadGoogleMapsAPI(() => {
          setTimeout(() => {
            if (mapRef.current) {
              initializeMap();
            }
          }, 100);
        });
      }
    }
  }, [isOpen, project]);

  if (!project) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-5xl md:max-h-none overflow-y-visible"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-description"
      >
        <DialogHeader>
          <DialogTitle id="dialog-title">Assign Location</DialogTitle>
          <DialogDescription id="dialog-description">
            {project.projectname} ({project.projectid})
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Search location</Label>
            <PlaceAutocomplete
              onPlaceSelect={(lat, lng) => {
                if (googleMap.current) {
                  googleMap.current.setCenter({ lat, lng });
                  googleMap.current.setZoom(17);
                }
              }}
            />
          </div>

          <div
            ref={mapRef}
            className="h-[440px] w-full overflow-hidden rounded-lg border"
            style={{ position: "relative" }}
          />

          <Input
            type="hidden"
            id="latitude"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
          />
          <Input
            type="hidden"
            id="longitude"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
          />

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="destructive"
              onClick={handleRemoveLocationFromServer}
              className="sm:mr-auto"
            >
              Clear Location
            </Button>

            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Assign Location</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
