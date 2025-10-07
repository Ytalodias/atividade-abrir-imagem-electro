const minBtn = document.getElementById('min-btn');
const maxBtn = document.getElementById('max-btn');
const closeBtn = document.getElementById('close-btn');
const openBtn = document.getElementById('open-image');
const info = document.getElementById('info');
const preview = document.getElementById('preview');
const statusBar = document.getElementById('status');

minBtn.addEventListener('click', () => window.electronAPI.minimize());
maxBtn.addEventListener('click', () => window.electronAPI.maximizeRestore());
closeBtn.addEventListener('click', () => window.electronAPI.close());

openBtn.addEventListener('click', async () => {
  const data = await window.electronAPI.openImage();
  if (!data) return;

  preview.src = `data:image/png;base64,${data.base64}`;
  info.innerHTML = `
    <p><strong>Nome:</strong> ${data.name}</p>
    <p><strong>Tamanho:</strong> ${(data.size/1024).toFixed(2)} KB</p>
  `;
});

window.electronAPI.onWindowStateUpdated(bounds => {
  statusBar.textContent = `Posição: (${bounds.x},${bounds.y}) | ${bounds.width}x${bounds.height}`;
});
