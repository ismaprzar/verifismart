const CALENDARIO_PLACAS = {
  "5": ["Amarillo", "Enero - Febrero / Julio - Agosto", 2],
  "6": ["Amarillo", "Enero - Febrero / Julio - Agosto", 2],
  "7": ["Rosa", "Febrero - Marzo / Agosto - Septiembre", 3],
  "8": ["Rosa", "Febrero - Marzo / Agosto - Septiembre", 3],
  "3": ["Rojo", "Marzo - Abril / Septiembre - Octubre", 4],
  "4": ["Rojo", "Marzo - Abril / Septiembre - Octubre", 4],
  "1": ["Verde", "Abril - Mayo / Octubre - Noviembre", 5],
  "2": ["Verde", "Abril - Mayo / Octubre - Noviembre", 5],
  "9": ["Azul", "Mayo - Junio / Noviembre - Diciembre", 6],
  "0": ["Azul", "Mayo - Junio / Noviembre - Diciembre", 6],
};

const CENTROS_BASE = [
  { Centro: "NA-950 / Alce Blanco", Zona: "Alce Blanco", Direccion: "Calle Nte Sur 53, Alce Blanco", lat: 19.4783545, lon: -99.2251387, Resenas: 3205 },
  { Centro: "NA-951 Santa María Nativitas", Zona: "Santa María Nativitas", Direccion: "Av. Dr. Gustavo Baz 95, Sta. María Nativitas", lat: 19.485303, lon: -99.230228, Resenas: 3084 },
  { Centro: "NA-954 Fiba Ambiental", Zona: "Santa Cruz Acatlán", Direccion: "Av. Jardines de San Mateo 7, Sta. Cruz Acatlán", lat: 19.4846725, lon: -99.2355766, Resenas: 1212 },
  { Centro: "Grupo Ambiental Viva", Zona: "Santa Cruz Acatlán", Direccion: "Los Tarahumaras 1-A, Sta. Cruz Acatlán", lat: 19.4870187, lon: -99.2465799, Resenas: 1561 },
  { Centro: "NA-948 Los Tarahumaras", Zona: "Santa Cruz Acatlán", Direccion: "Los Tarahumaras 18, Sta. Cruz Acatlán", lat: 19.4871689, lon: -99.2465827, Resenas: 1036 },
  { Centro: "Na-815 Naucalpan Centro", Zona: "Naucalpan Centro", Direccion: "Calz. de los Remedios 36, Naucalpan Centro", lat: 19.4734082, lon: -99.2389166, Resenas: 663 },
];

const RHO_MIN = 0.45, RHO_MAX = 0.90;
const minResenas = Math.min(...CENTROS_BASE.map((c) => c.Resenas));
const maxResenas = Math.max(...CENTROS_BASE.map((c) => c.Resenas));

const CENTROS = CENTROS_BASE.map((c) => ({
  ...c,
  Ocupacion_rho: Number(
    (RHO_MIN + ((RHO_MAX - RHO_MIN) * (c.Resenas - minResenas)) / (maxResenas - minResenas)).toFixed(2)
  ),
}));

const REF_LAT = 19.4785, REF_LON = -99.2396;
const FACTOR_CIRCUITO = 1.3;
const TILES_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const TILES_ATTR = "Tiles &copy; Esri";

function distanciaKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const p1 = toRad(lat1), p2 = toRad(lat2);
  const dphi = p2 - p1;
  const dlam = toRad(lon2 - lon1);
  const a = Math.sin(dphi / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dlam / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function estimarEsperaMin(rho, mod, hora, cierre) {
  const base = mod === "Con Cita" ? 18.0 : 52.0;
  const t = hora - 8;
  const factorHorario = 1.0 + 0.35 * ((t * (11 - t)) / 30.25);
  const factorCierre = cierre ? 1.45 : 1.0;
  return Number((base * (0.6 + rho) * factorHorario * factorCierre).toFixed(1));
}

function caja(contenido, fondo, borde) {
  return `<div class="caja" style="background:${fondo};border-left-color:${borde}">${contenido}</div>`;
}

// Poblar selector de centros
const elDigito = document.getElementById("digito");
const elCierre = document.getElementById("cierre");
const elOrigen = document.getElementById("origen");
const elLat = document.getElementById("lat");
const elLon = document.getElementById("lon");
const elHora = document.getElementById("hora");
const elHoraValor = document.getElementById("hora-valor");
const elCentro = document.getElementById("centro");
const elResultados = document.getElementById("resultados");

CENTROS.forEach((c) => {
  const opt = document.createElement("option");
  opt.value = c.Centro;
  opt.textContent = c.Centro;
  elCentro.appendChild(opt);
});

// Inicializar mapa Leaflet
const mapa = L.map("mapa").setView([REF_LAT, REF_LON], 14);
L.tileLayer(TILES_URL, { attribution: TILES_ATTR }).addTo(mapa);
const capaMarcadores = L.layerGroup().addTo(mapa);

function obtenerModalidad() {
  return document.querySelector('input[name="modalidad"]:checked').value;
}

function actualizar() {
  const manual = elOrigen.value === "manual";
  elLat.disabled = !manual;
  elLon.disabled = !manual;
  elHoraValor.textContent = `${elHora.value}:00`;

  const latU = manual ? parseFloat(elLat.value) || REF_LAT : REF_LAT;
  const lonU = manual ? parseFloat(elLon.value) || REF_LON : REF_LON;
  const mod = obtenerModalidad();
  const hora = parseInt(elHora.value, 10);
  const cierre = elCierre.checked;

  const centrosCalc = CENTROS.map((c) => ({
    ...c,
    Distancia_km: Number((distanciaKm(latU, lonU, c.lat, c.lon) * FACTOR_CIRCUITO).toFixed(1)),
    Mapa: `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lon}`,
  }));

  const [color, periodo] = CALENDARIO_PLACAS[elDigito.value];
  const fila = centrosCalc.find((c) => c.Centro === elCentro.value) || centrosCalc[0];
  const espera = estimarEsperaMin(fila.Ocupacion_rho, mod, hora, cierre);
  const saturado = espera > 45.0;

  let html = `
    <h3>1. Periodo según tu placa</h3>
    ${caja(`<b>Engomado ${color} (terminación ${elDigito.value}):</b> tu periodo oficial es <b>${periodo}</b>.`, "#e8f1fb", "#2b7de9")}
  `;
  if (cierre) {
    html += caja(
      "Alerta de cierre de plazo (k ≥ 2.0): la afluencia sube más de 30 % sobre la capacidad promedio; se esperan filas prolongadas.",
      "#fff6db",
      "#e0a800"
    );
  }

  html += `
    <h3>2. Tu visita</h3>
    <p>📍 <b>${fila.Centro}</b> — ${fila.Direccion}<br>
    A ~${fila.Distancia_km} km de tu punto de partida · <a href="${fila.Mapa}" target="_blank" rel="noopener">Ver en Google Maps</a></p>
    <h3>3. Tiempo de espera promedio estimado</h3>
    <div class="espera-num">${espera} min</div>
    <div style="color:${saturado ? "#c62828" : "#2e7d32"};font-weight:bold">${saturado ? "Saturación alta (> 45 min)" : "Flujo fluido"}</div>
    <div>Espera estimada en ${fila.Centro} (${mod})</div>
  `;

  if (saturado) {
    html += caja("El tiempo de espera supera los 45 minutos. Alternativas cercanas con menor saturación:", "#fdecea", "#c62828");
    const mejores = centrosCalc
      .filter((c) => c.Centro !== fila.Centro)
      .map((c) => {
        const espAlt = estimarEsperaMin(c.Ocupacion_rho, mod, hora, cierre);
        return { ...c, Espera_Estimada_min: espAlt, Ahorro_min: Number((espera - espAlt).toFixed(1)) };
      })
      .filter((c) => c.Espera_Estimada_min < espera)
      .sort((a, b) => a.Espera_Estimada_min - b.Espera_Estimada_min || a.Distancia_km - b.Distancia_km)
      .slice(0, 3);

    if (mejores.length === 0) {
      html += "<p>Ningún otro centro del catálogo tiene menor espera en este horario.</p>";
    } else {
      html += `
        <table>
          <thead><tr><th>Centro</th><th>Zona</th><th>Distancia (km)</th><th>Espera (min)</th><th>Ahorro (min)</th><th>Mapa</th></tr></thead>
          <tbody>
            ${mejores.map((m) => `
              <tr>
                <td>${m.Centro}</td>
                <td>${m.Zona}</td>
                <td>${m.Distancia_km}</td>
                <td>${m.Espera_Estimada_min}</td>
                <td>${m.Ahorro_min}</td>
                <td><a href="${m.Mapa}" target="_blank" rel="noopener">Abrir</a></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }
  } else {
    html += caja("El centro seleccionado presenta condiciones óptimas de atención en ese horario.", "#e6f4ea", "#2e7d32");
  }

  elResultados.innerHTML = html;

  // Actualizar marcadores en el mapa
  capaMarcadores.clearLayers();
  const bounds = [[latU, lonU]];
  L.circleMarker([latU, lonU], { radius: 8, color: "#c62828", fillColor: "#e53935", fillOpacity: 0.9 })
    .bindTooltip("Tu punto de partida")
    .addTo(capaMarcadores);

  centrosCalc.forEach((c) => {
    bounds.push([c.lat, c.lon]);
    L.marker([c.lat, c.lon])
      .bindTooltip(`${c.Centro} — ${c.Distancia_km} km`)
      .bindPopup(`<b>${c.Centro}</b><br>${c.Direccion}`)
      .addTo(capaMarcadores);
  });
  mapa.fitBounds(bounds, { padding: [24, 24] });
}

document.querySelectorAll("#form-verifismart input, #form-verifismart select").forEach((el) => {
  el.addEventListener("input", actualizar);
  el.addEventListener("change", actualizar);
});

actualizar();
const elBtnUbicacion = document.getElementById("btn-ubicacion");
const elGeoStatus = document.getElementById("geo-status");

elBtnUbicacion.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    elGeoStatus.textContent = "Tu navegador no soporta geolocalización.";
    return;
  }

  elBtnUbicacion.disabled = true;
  elGeoStatus.textContent = "Obteniendo tu ubicación...";

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const latActual = Number(pos.coords.latitude.toFixed(6));
      const lonActual = Number(pos.coords.longitude.toFixed(6));

      elOrigen.value = "manual";
      elLat.disabled = false;
      elLon.disabled = false;
      elLat.value = latActual;
      elLon.value = lonActual;

      elGeoStatus.textContent = `Ubicación detectada (${latActual}, ${lonActual}). Puedes ajustarla si lo deseas.`;
      elBtnUbicacion.disabled = false;
      actualizar();
    },
    (err) => {
      const mensajes = {
        1: "Permiso de ubicación denegado. Puedes escribir tus coordenadas manualmente.",
        2: "No se pudo determinar tu ubicación en este momento.",
        3: "Se agotó el tiempo para obtener tu ubicación.",
      };
      elGeoStatus.textContent = mensajes[err.code] || "Error al obtener la ubicación.";
      elBtnUbicacion.disabled = false;
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
});
