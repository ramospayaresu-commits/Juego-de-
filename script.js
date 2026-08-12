// 1. Traemos elementos del HTML
const lienzo = document.getElementById('lienzo');
const ctx = lienzo.getContext('2d');
const textoPuntos = document.getElementById('puntuacion');
const textoVidas = document.getElementById('vidas');
const botonReiniciar = document.getElementById('botonReiniciar');

// 2. Ajustamos la resolución real del lienzo (para que no se vea borroso en celular)
function ajustarLienzo() {
    const tamano = lienzo.clientWidth; // Tamaño que se ve en pantalla
    lienzo.width = tamano;
    lienzo.height = tamano;
}
ajustarLienzo();
// Si el usuario gira el celular, reajustamos el tamaño
window.addEventListener('resize', ajustarLienzo);

// 3. Variables del juego
let barra = {
    ancho: 100,
    alto: 15,
    x: 0,
    y: 0,
    color: '#00ff88'
};
let estrellas = []; // Array donde guardamos todas las estrellas que caen
let puntuacion = 0;
let vidas = 3;
let juegoTerminado = false;
let velocidadCaida = 2; // Aumenta un poco cada vez que atrapas una estrella

// Posicionamos la barra abajo del todo al empezar
function posicionarBarra() {
    barra.x = (lienzo.width - barra.ancho) / 2; // Centrada
    barra.y = lienzo.height - barra.alto - 10; // 10px arriba del borde inferior
}
posicionarBarra();

// 4. EVENTOS TÁCTILES (FUNCIONAN EN CELULAR) + clic para PC
function moverBarra(posicionX) {
    if (juegoTerminado) return;
    // Centramos la barra donde está el dedo
    barra.x = posicionX - barra.ancho / 2;
    // Evitamos que la barra se salga por los lados
    if (barra.x < 0) barra.x = 0;
    if (barra.x + barra.ancho > lienzo.width) barra.x = lienzo.width - barra.ancho;
}

// Evento: tocan la pantalla
lienzo.addEventListener('touchstart', (e) => {
    e.preventDefault(); // Bloquea gestos del navegador
    const toque = e.touches[0]; // Tomamos el primer dedo que toca
    const rect = lienzo.getBoundingClientRect();
    moverBarra(toque.clientX - rect.left); // Calculamos posición dentro del lienzo
});

// Evento: deslizan el dedo por la pantalla
lienzo.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const toque = e.touches[0];
    const rect = lienzo.getBoundingClientRect();
    moverBarra(toque.clientX - rect.left);
});

// Evento: hacen clic (para jugar en PC también)
lienzo.addEventListener('mousemove', (e) => {
    const rect = lienzo.getBoundingClientRect();
    moverBarra(e.clientX - rect.left);
});

// 5. Generar estrellas nuevas cada cierto tiempo
function generarEstrella() {
    if (juegoTerminado) return;
    const tamano = 20;
    estrellas.push({
        x: Math.random() * (lienzo.width - tamano), // Posición horizontal aleatoria
        y: -tamano, // Empieza FUERA de la pantalla, arriba
        tamano: tamano,
        velocidad: velocidadCaida + Math.random() * 1.5 // Velocidad un poco distinta cada una
    });
}
// Generamos una estrella nueva cada 700ms (0.7 segundos)
setInterval(generarEstrella, 700);

// 6. Actualizar estado del juego (mover estrellas, comprobar colisiones)
function actualizar() {
    if (juegoTerminado) return;

    // Recorremos todas las estrellas
    for (let i = estrellas.length - 1; i >= 0; i--) {
        const estrella = estrellas[i];
        estrella.y += estrella.velocidad; // La movemos hacia abajo

        // ✅ COMPROBAMOS SI ATRAPÓ LA ESTRELLA
        if (
            estrella.x + estrella.tamano > barra.x && // Lado derecho estrella > lado izquierdo barra
            estrella.x < barra.x + barra.ancho && // Lado izquierdo estrella < lado derecho barra
            estrella.y + estrella.tamano > barra.y && // Base estrella > tope barra
            estrella.y < barra.y + barra.alto // Tope estrella < base barra
        ) {
            estrellas.splice(i, 1); // Borramos la estrella atrapada
            puntuacion += 10;
            textoPuntos.textContent = `Puntos: ${puntuacion}`;
            velocidadCaida += 0.05; // Aumentamos un poco la dificultad
            continue; // Pasamos a la siguiente estrella
        }

        // ❌ COMPROBAMOS SI LA ESTRELLA CAYÓ AL SUELO
        if (estrella.y > lienzo.height) {
            estrellas.splice(i, 1); // Borramos la estrella que se cayó
            vidas--;
            actualizarVidas();
            if (vidas <= 0) {
                terminarJuego();
            }
        }
    }
}

// Actualizamos los corazones en pantalla
function actualizarVidas() {
    let corazones = '';
    for (let i = 0; i < vidas; i++) corazones += '❤️';
    for (let i = vidas; i < 3; i++) corazones += '🖤';
    textoVidas.textContent = corazones;
}

// 7. Dibujar TODO en el lienzo
function dibujar() {
    // Limpiamos el lienzo cada frame
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);

    // Dibujamos la barra
    ctx.fillStyle = barra.color;
    ctx.shadowColor = barra.color;
    ctx.shadowBlur = 10; // Brillo suave
    ctx.fillRect(barra.x, barra.y, barra.ancho, barra.alto);
    ctx.shadowBlur = 0; // Quitamos el brillo para lo demás

    // Dibujamos todas las estrellas
    ctx.fillStyle = '#ffd700';
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 15;
    estrellas.forEach(estrella => {
        // Dibujamos una estrella de 5 puntas (fórmula matemática sencilla)
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const radio = i % 2 === 0 ? estrella.tamano / 2 : estrella.tamano / 4;
            const angulo = (i * Math.PI) / 5 - Math.PI / 2;
            const x = estrella.x + estrella.tamano / 2 + Math.cos(angulo) * radio;
            const y = estrella.y + estrella.tamano / 2 + Math.sin(angulo) * radio;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
    });
    ctx.shadowBlur = 0;

    // Si terminó el juego, mostramos mensaje
    if (juegoTerminado) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, lienzo.width, lienzo.height);
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.font = `bold ${lienzo.width * 0.08}px Arial`;
        ctx.fillText('¡Juego Terminado!', lienzo.width/2, lienzo.height/2 - 30);
        ctx.font = `${lienzo.width * 0.05}px Arial`;
        ctx.fillText(`Puntuación final: ${puntuacion}`, lienzo.width/2, lienzo.height/2 + 10);
        ctx.fillText('Toca el botón para reiniciar', lienzo.width/2, lienzo.height/2 + 50);
    }
}

// 8. Terminar juego
function terminarJuego() {
    juegoTerminado = true;
}

// 9. Reiniciar TODO sin recargar la página
botonReiniciar.addEventListener('click', reiniciarJuego);
function reiniciarJuego() {
    estrellas = [];
    puntuacion = 0;
    vidas = 3;
    velocidadCaida = 2;
    juegoTerminado = false;
    textoPuntos.textContent = 'Puntos: 0';
    actualizarVidas();
    posicionarBarra();
}

// 10. Bucle PRINCIPAL del juego (se ejecuta ~60 veces por segundo, muy suave)
function bucleJuego() {
    actualizar();
    dibujar();
    requestAnimationFrame(bucleJuego); // Forma moderna de hacer bucles de juego
}
bucleJuego();
