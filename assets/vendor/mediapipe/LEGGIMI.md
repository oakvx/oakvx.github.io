MediaPipe Tasks Vision 1.5.0 (npm `@mediapipe/tasks-vision`) e il modello `selfie_segmenter` (float16) di Google, licenza Apache 2.0.
Servono ad `assets/magazzino/ritaglio.js` per togliere lo sfondo alle foto, nel browser di chi le carica.

Modifiche a `vision_bundle.mjs`: tolto l'invio delle statistiche d'uso a Google (`flush` non spedisce più niente) e il
rimando alla mappa dei sorgenti. Il resto è come nel pacchetto. Aggiornandolo, la modifica va rifatta: la controlla
`test/sito/magazzino-foto.test.mjs`.
