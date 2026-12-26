(function () {
  'use strict';

  var input = document.querySelector('.permit-file-input');
  var form = input && input.closest('form');
  var button = form && form.querySelector('[data-permit-submit]');
  var status = form && form.querySelector('[data-permit-file-status]');
  if (!input || !form || !button || !status) return;

  var maxBytes = 10 * 1024 * 1024;
  var optimizeAboveBytes = 8 * 1024 * 1024;
  var invalidSelection = true;
  button.disabled = true;

  function megabytes(bytes) { return (bytes / (1024 * 1024)).toFixed(1) + ' MB'; }

  function canvasBlob(canvas, type, quality) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, type, quality); });
  }

  async function optimizeImage(file) {
    if (!window.createImageBitmap) return null;
    var bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    try {
      var scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      var context = canvas.getContext('2d', { alpha: false });
      if (!context) return null;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      var blob = null;
      for (var quality of [0.88, 0.82, 0.76, 0.68, 0.60]) {
        blob = await canvasBlob(canvas, 'image/webp', quality);
        if (!blob || (blob.type !== 'image/webp' && blob.type !== 'image/jpeg')) {
          blob = await canvasBlob(canvas, 'image/jpeg', quality);
        }
        if (blob && blob.size <= optimizeAboveBytes) break;
      }
      if (!blob || blob.size >= file.size) return null;
      var extension = blob.type === 'image/webp' ? '.webp' : '.jpg';
      var baseName = file.name.replace(/\.(png|jpe?g|webp)$/i, '');
      return new File([blob], baseName + extension, { type: blob.type, lastModified: Date.now() });
    } finally {
      bitmap.close();
    }
  }

  function replaceSelectedFile(file) {
    var transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
  }

  input.addEventListener('change', async function () {
    var file = input.files && input.files[0];
    invalidSelection = !file;
    button.disabled = !file;
    status.textContent = '';
    if (!file) return;

    var originalSize = file.size;
    var isImage = /^image\/(png|jpeg|webp)$/i.test(file.type);
    if (isImage && file.size > optimizeAboveBytes) {
      button.disabled = true;
      status.textContent = 'Optimizando la imagen en este dispositivo…';
      try {
        var optimized = await optimizeImage(file);
        if (optimized) {
          replaceSelectedFile(optimized);
          file = optimized;
        }
      } catch (error) {
        console.warn('No se pudo optimizar la imagen del permiso.', error);
      }
    }

    invalidSelection = file.size > maxBytes;
    button.disabled = invalidSelection;
    if (invalidSelection) {
      status.textContent = 'El archivo ocupa ' + megabytes(file.size) + '. El máximo es 10 MB. Reduce el PDF o elige una imagen más ligera.';
    } else if (file.size !== originalSize) {
      status.textContent = 'Imagen optimizada: ' + megabytes(originalSize) + ' → ' + megabytes(file.size) + '. Se conserva una copia legible para la revisión.';
    } else {
      status.textContent = file.name + ' · ' + megabytes(file.size);
    }
  });

  form.addEventListener('submit', function (event) {
    if (!input.files || !input.files.length || invalidSelection) {
      event.preventDefault();
      status.textContent = input.files && input.files.length
        ? 'El archivo supera el máximo de 10 MB.'
        : 'Selecciona el permiso antes de subirlo.';
    }
  });
})();
