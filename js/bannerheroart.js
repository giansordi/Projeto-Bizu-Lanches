/* ==========================================================
   Banner animado – InsanoBurguer
   Troca as imagens do banner da página inicial para dar
   a impressão de vídeo.
   ========================================================== */

const frames = [
  'assets/imagens/frame1.jpeg',
  'assets/imagens/frame2.jpeg',
  'assets/imagens/frame3.jpeg',
  'assets/imagens/frame4.jpeg',
  'assets/imagens/frame5.jpeg',
  'assets/imagens/frame6.jpeg',
];

const imgEl = document.getElementById('quadro');

if (!imgEl) {
  console.error('Não encontrei o elemento com id="quadro".');
} else {
  let indiceAtual = 0;

  // Pré-carrega os quadros
  frames.forEach((src) => {
    const imagem = new Image();
    imagem.src = src;
  });

  // Garante que a animação comece no primeiro quadro
  imgEl.src = frames[0];

  // Troca o quadro sem parar
  setInterval(() => {
    indiceAtual = (indiceAtual + 1) % frames.length;
    imgEl.src = frames[indiceAtual];
  }, 125); // 8 quadros por segundo
}
