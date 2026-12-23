document.currentScript.outerHTML = `<!-- Oferta de modo ligero (solo si el teléfono es débil o la pelea
     va lenta y el usuario aún no decide; ver ccMaybeOfferLight) -->
<div id="cc-light-banner" class="hidden" role="dialog" aria-label="Modo ligero">
  <h3>🐢 ¿Va lento en tu teléfono?</h3>
  <p>Activa el <b>modo ligero</b>: la pelea sigue en 3D igual, solo baja un poco la calidad para que corra suave. Puedes apagarlo cuando quieras en Inicio, en Ajustes.</p>
  <div class="cc-light-btns">
    <button id="cc-light-yes" onclick="ccAnswerLightOffer(true)">Activar modo ligero</button>
    <button id="cc-light-no" onclick="ccAnswerLightOffer(false)">Ahora no</button>
  </div>
</div>

`;
