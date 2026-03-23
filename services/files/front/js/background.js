const canvas = document.getElementById('space-bg');
const ctx = canvas.getContext('2d');

let width, height;
const stars = [];
const numStars = 200;
const speed = 2;

function initStars() {
    stars.length = 0; // Clear existing stars
    for (let i = 0; i < numStars; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            z: Math.random() * width
        });
    }
}

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    initStars();
}
window.addEventListener('resize', resize);
resize();

function animate() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "white";
    
    stars.forEach(star => {
        star.z -= speed;

        if (star.z <= 0) {
            star.z = width;
            star.x = Math.random() * width;
            star.y = Math.random() * height;
        }

        const x = (star.x - width / 2) * (width / star.z);
        const y = (star.y - height / 2) * (width / star.z);
        
        const size = (1 - star.z / width) * 3;

        ctx.beginPath();
        ctx.arc(x + width / 2, y + height / 2, size, 0, Math.PI * 2);
        ctx.fill();
    });

    requestAnimationFrame(animate);
}

animate();