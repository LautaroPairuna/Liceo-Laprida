"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { coords } from "@/lib/institution";

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// `avoid` is a selector for an element floating over the map (desktop only): the map zoom control moves
// to the right and the marker is shifted into the visible area beside that element.
export default function LiceoMap({
  name,
  address,
  avoid,
}: {
  name: string;
  address: string;
  avoid?: string;
}) {
  const mapElement = useRef<HTMLDivElement>(null);

  // Leaflet owns this DOM node: the map is created on mount and torn down when the address changes.
  useEffect(() => {
    if (!mapElement.current) return;
    const map = L.map(mapElement.current, {
      center: [coords.lat, coords.lng],
      zoom: 17,
      scrollWheelZoom: false,
      zoomControl: !avoid,
    });
    if (avoid) L.control.zoom({ position: "topright" }).addTo(map);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const logoMarker = L.divIcon({
      className: "lpl-map-marker-shell",
      html: '<span class="lpl-map-marker"><strong>Liceo</strong><small>Laprida</small></span>',
      iconSize: [92, 72],
      iconAnchor: [46, 68],
      popupAnchor: [0, -65],
    });

    L.marker([coords.lat, coords.lng], { icon: logoMarker, title: name, alt: name, keyboard: true })
      .addTo(map)
      .bindPopup(`<strong>${escapeHtml(name)}</strong><br>${escapeHtml(address)}`)
      .openPopup();

    const refresh = () => map.invalidateSize();
    const desktop = window.matchMedia("(min-width: 821px)");
    const recenter = () => {
      map.setView([coords.lat, coords.lng], map.getZoom(), { animate: false });
      const container = mapElement.current;
      const cover = avoid ? document.querySelector(avoid) : null;
      if (!container || !cover || !desktop.matches) return;
      const covered =
        cover.getBoundingClientRect().right + 24 - container.getBoundingClientRect().left;
      if (covered > 0) map.panBy([-covered / 2, 0], { animate: false });
    };
    const frame = requestAnimationFrame(() => {
      refresh();
      recenter();
    });
    const observer = new ResizeObserver(refresh);
    observer.observe(mapElement.current);
    // Reapply (or drop) the desktop offset only when the viewport crosses the breakpoint, so user panning is kept.
    const onBreakpointChange = () => {
      refresh();
      recenter();
    };
    if (avoid) desktop.addEventListener("change", onBreakpointChange);

    return () => {
      cancelAnimationFrame(frame);
      desktop.removeEventListener("change", onBreakpointChange);
      observer.disconnect();
      map.remove();
    };
  }, [address, name, avoid]);

  return (
    <section
      ref={mapElement}
      className="lpl-map"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the Leaflet map is keyboard-operable once focused
      tabIndex={0}
      aria-label={`Mapa interactivo de ${name}. Usá los controles para acercar, alejar o desplazar el mapa.`}
    />
  );
}
