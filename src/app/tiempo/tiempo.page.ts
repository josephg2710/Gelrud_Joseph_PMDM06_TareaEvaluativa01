import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonSearchbar, IonButton, IonIcon, IonSpinner, IonText
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { searchOutline } from 'ionicons/icons';

const API_KEY = '91d8229b34781273b68bf06ed76fc021';

@Component({
  selector: 'app-tiempo',
  templateUrl: 'tiempo.page.html',
  styleUrls: ['tiempo.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonSearchbar, IonButton, IonIcon, IonSpinner, IonText
  ]
})
export class TiempoPage {

  ciudad     = '';
  cargando   = false;
  error      = '';
  datos: any = null;

  constructor() {
    addIcons({ searchOutline });
  }

  async buscar() {
    if (!this.ciudad.trim()) return;
    this.cargando = true;
    this.error    = '';
    this.datos    = null;

    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(this.ciudad)}&appid=${API_KEY}&units=metric&lang=es`;
      const res  = await fetch(url);
      if (!res.ok) throw new Error('Ciudad no encontrada');
      this.datos = await res.json();
    } catch (e: any) {
      this.error = e.message ?? 'Error al obtener el tiempo';
    } finally {
      this.cargando = false;
    }
  }

  get icono() {
    return this.datos
      ? `https://openweathermap.org/img/wn/${this.datos.weather[0].icon}@2x.png`
      : '';
  }
}
