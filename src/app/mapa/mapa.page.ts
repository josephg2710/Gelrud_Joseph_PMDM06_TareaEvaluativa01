import { Component, NgZone, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonButtons, IonBackButton
} from '@ionic/angular/standalone';
import * as L from 'leaflet';
import { Share } from '@capacitor/share';

const iconoMarker = L.icon({
  iconUrl: 'assets/leaflet/marker-icon.png',
  iconRetinaUrl: 'assets/leaflet/marker-icon-2x.png',
  shadowUrl: 'assets/leaflet/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconoMarker;

@Component({
  selector: 'app-mapa',
  templateUrl: './mapa.page.html',
  styleUrls: ['./mapa.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonButtons, IonBackButton
  ]
})
export class MapaPage implements OnDestroy {

  private map!: L.Map;
  private marcadorDestino: L.Marker | null = null;
  private rutaPolyline: L.Polyline | null = null;

  infoRuta   : string = '';
  destinoLat : number | null = null;
  destinoLng : number | null = null;

  private readonly MADRID: L.LatLngTuple = [40.4168, -3.7038];

  constructor(private ngZone: NgZone) {}

  ionViewDidEnter() {
    this.inicializarMapa();
  }

  inicializarMapa() {
    if (this.map) {
      this.map.remove();
      (this.map as any) = null;
    }

    this.map = L.map('mapa', { zoomControl: false }).setView(this.MADRID, 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(this.map);

    L.marker(this.MADRID, { icon: iconoMarker })
      .addTo(this.map)
      .bindPopup('<b>Madrid</b><br>Origen')
      .openPopup();

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.seleccionarDestino(e.latlng);
    });
  }

  async seleccionarDestino(latlng: L.LatLng) {
    if (this.marcadorDestino) this.map.removeLayer(this.marcadorDestino);
    if (this.rutaPolyline)    { this.map.removeLayer(this.rutaPolyline); this.rutaPolyline = null; }

    this.infoRuta   = '';
    this.destinoLat = latlng.lat;
    this.destinoLng = latlng.lng;

    this.marcadorDestino = L.marker(latlng, { icon: iconoMarker })
      .addTo(this.map)
      .bindPopup('Destino seleccionado')
      .openPopup();

    const origen  = `${this.MADRID[1]},${this.MADRID[0]}`;
    const destino = `${latlng.lng},${latlng.lat}`;
    const url = `https://router.project-osrm.org/route/v1/driving/${origen};${destino}?overview=full&geometries=geojson`;

    try {
      const response = await fetch(url);
      const data = await response.json();

      if (data.code !== 'Ok' || !data.routes?.length) {
        console.error('OSRM sin ruta:', data);
        return;
      }

      const ruta = data.routes[0];
      const km = (ruta.distance / 1000).toFixed(0);
      const totalMin = Math.round(ruta.duration / 60);
      const horas    = Math.floor(totalMin / 60);
      const minutos  = totalMin % 60;
      const tiempoTexto = horas > 0 ? `${horas}h ${minutos}min` : `${minutos}min`;
      this.ngZone.run(() => {
        this.infoRuta = `${km} km · ${tiempoTexto}`;
      });

      const coordenadas: L.LatLngTuple[] = ruta.geometry.coordinates.map(
        (c: number[]) => [c[1], c[0]] as L.LatLngTuple
      );
      this.rutaPolyline = L.polyline(coordenadas, {
        color: '#0055ff', weight: 5, opacity: 0.8
      }).addTo(this.map);

      this.map.fitBounds(this.rutaPolyline.getBounds(), { padding: [40, 40] });

    } catch (error) {
      console.error('Error al obtener la ruta:', error);
    }
  }

  /**
   * Comparte la ruta calculada usando la Share API nativa.
   * Genera un enlace de Google Maps con origen (Madrid) y el destino
   * pulsado en el mapa, junto con la distancia y tiempo estimado.
   */
  async compartirRuta() {
    if (!this.infoRuta || this.destinoLat === null || this.destinoLng === null) return;

    const gmapsUrl =
      `https://www.google.com/maps/dir/${this.MADRID[0]},${this.MADRID[1]}/${this.destinoLat},${this.destinoLng}`;

    try {
      await Share.share({
        title      : 'Ruta desde Madrid',
        text       : `📍 Ruta desde Madrid → ${this.infoRuta}\nVer en Google Maps:`,
        url        : gmapsUrl,
        dialogTitle: 'Compartir ruta',
      });
    } catch (err: any) {
      // El usuario cerró el sheet → no es error real
      console.log('Share cancelado:', err?.message);
    }
  }

  zoomIn()  { this.map.zoomIn();  }
  zoomOut() { this.map.zoomOut(); }

  ionViewWillLeave() {
    if (this.map) { this.map.remove(); (this.map as any) = null; }
  }

  ngOnDestroy() {
    if (this.map) this.map.remove();
  }
}
