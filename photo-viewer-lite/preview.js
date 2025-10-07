const img = document.getElementById('thumb');

window.electronAPI.onLoadPreview((imagePath) => {
  // Coloca caminho absoluto da imagem
  img.src = `file://${imagePath}`;
});
