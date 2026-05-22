import { Component, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
  IonBackButton, IonButton, IonIcon, IonText, IonToast
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { micOutline, saveOutline, shareOutline } from 'ionicons/icons';

import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Share } from '@capacitor/share';

@Component({
  selector: 'app-voz',
  templateUrl: 'voz.page.html',
  styleUrls: ['voz.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
    IonBackButton, IonButton, IonIcon, IonText, IonToast
  ]
})
export class VozPage {

  statusMsg  = 'Di "foto" para abrir la cámara';
  fotoUrl    : string | undefined;
  fotoBase64 : string | undefined;
  fotoPath   : string | undefined;   // ruta nativa del archivo guardado

  toastAbierto = false;
  toastMsg     = '';
  toastColor   = 'success';

  escuchando = false;

  constructor(
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ micOutline, saveOutline, shareOutline });
  }

  private resetEstado() {
    this.fotoUrl    = undefined;
    this.fotoBase64 = undefined;
    this.fotoPath   = undefined;
    this.escuchando = false;
    this.statusMsg  = 'Di "foto" para abrir la cámara';
    this.cdr.detectChanges();
  }

  async iniciarVoz() {
    if (this.escuchando) return;

    try {
      const permiso = await SpeechRecognition.requestPermissions();
      if (permiso.speechRecognition !== 'granted') {
        this.statusMsg = 'Permiso de micrófono denegado';
        return;
      }

      await SpeechRecognition.removeAllListeners();
      this.escuchando = true;
      this.statusMsg  = 'Escuchando... di "foto"';
      this.cdr.detectChanges();

      SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
        const texto = (data.matches ?? []).join(' ').toLowerCase();
        console.log('Detectado:', texto);

        if (texto.includes('foto') || texto.includes('photo')) {
          this.escuchando = false;
          SpeechRecognition.removeAllListeners();
          SpeechRecognition.stop().catch(() => {});

          this.ngZone.run(() => {
            this.statusMsg = 'Detectado "foto". Abriendo cámara...';
            this.cdr.detectChanges();
          });

          setTimeout(() => {
            this.ngZone.run(() => this.abrirCamara());
          }, 600);
        }
      });

      await SpeechRecognition.start({
        language      : 'es-ES',
        maxResults    : 5,
        partialResults: true,
        popup         : false,
      });

    } catch (err: any) {
      this.escuchando = false;
      const msg = err?.message ?? JSON.stringify(err);
      this.ngZone.run(() => {
        this.statusMsg = msg === 'No match' || msg === 'Client side error'
          ? 'No te escuché. Pulsa de nuevo.'
          : 'Error voz: ' + msg;
        this.cdr.detectChanges();
      });
    }
  }

  async abrirCamara() {
    try {
      this.statusMsg = 'Solicitando permiso de cámara...';
      this.cdr.detectChanges();

      const permisos = await Camera.requestPermissions();
      if (permisos.camera !== 'granted') {
        this.ngZone.run(() => {
          this.statusMsg = 'Permiso de cámara denegado. Actívalo en Ajustes.';
          this.cdr.detectChanges();
        });
        return;
      }

      this.ngZone.run(() => {
        this.statusMsg = 'Abriendo cámara...';
        this.cdr.detectChanges();
      });

      const foto = await Camera.getPhoto({
        quality       : 90,
        allowEditing  : false,
        resultType    : CameraResultType.Uri,   // Uri para poder compartir el archivo
        source        : CameraSource.Camera,
        saveToGallery : true,
      });

      this.ngZone.run(() => {
        this.fotoUrl  = foto.webPath;
        this.fotoPath = foto.path;
        this.statusMsg = 'Foto tomada. Guárdala o compártela.';
        this.cdr.detectChanges();
      });

    } catch (err: any) {
      const msg = err?.message ?? JSON.stringify(err);
      console.error('Error cámara:', msg);
      this.ngZone.run(() => {
        this.fotoUrl   = undefined;
        this.fotoPath  = undefined;
        this.statusMsg = msg.toLowerCase().includes('cancel')
          ? 'Cámara cancelada. Pulsa el botón para intentarlo de nuevo.'
          : 'Error cámara: ' + msg;
        this.cdr.detectChanges();
      });
    }
  }

  async guardarFoto() {
    if (!this.fotoUrl) {
      this.mostrarToast('No hay foto para guardar', 'warning');
      return;
    }
    // saveToGallery:true ya guardó la foto en la galería al tomarla
    this.mostrarToast('✓ Foto guardada en la galería del dispositivo', 'success');

    setTimeout(() => {
      this.ngZone.run(() => this.resetEstado());
    }, 1500);
  }

  /**
   * Comparte la foto usando la Share API nativa del dispositivo.
   * Abre el sheet nativo con todas las apps disponibles (WhatsApp,
   * Telegram, Gmail, etc.) y pasa el archivo de imagen directamente.
   */
  async compartirFoto() {
    if (!this.fotoUrl) {
      this.mostrarToast('Primero toma una foto', 'warning');
      return;
    }

    try {
      await Share.share({
        title  : 'Foto capturada por voz',
        text   : 'Foto tomada con la app de reconocimiento de voz 📸',
        url    : this.fotoPath ?? this.fotoUrl,
        dialogTitle: 'Compartir foto',
      });

      this.mostrarToast('✓ Foto compartida', 'success');
    } catch (err: any) {
      // El usuario cerró el sheet sin compartir → no es un error real
      if (!err?.message?.toLowerCase().includes('cancel')) {
        this.mostrarToast('Error al compartir: ' + (err?.message ?? ''), 'danger');
      }
    }
  }

  mostrarToast(msg: string, color: string) {
    this.ngZone.run(() => {
      this.toastMsg     = msg;
      this.toastColor   = color;
      this.toastAbierto = true;
      this.cdr.detectChanges();
    });
  }
}
