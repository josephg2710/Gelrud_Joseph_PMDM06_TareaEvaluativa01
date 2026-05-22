import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonCard, IonCardContent, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { micOutline, mapOutline, cloudOutline } from 'ionicons/icons';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonCard, IonCardContent, IonIcon
  ]
})
export class HomePage {
  constructor(private router: Router) {
    addIcons({ micOutline, mapOutline, cloudOutline });
  }

  irAVoz() {
    this.router.navigate(['/tabs/voz']);
  }

  irAMapa() {
    this.router.navigate(['/tabs/mapa']);
  }

  irATiempo() {
    this.router.navigate(['/tabs/tiempo']);
  }
}
