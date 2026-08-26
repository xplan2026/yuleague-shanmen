/* =============================================================
 * 渝乐盟 · 巴渝修仙宗门 · 仙鹤翱翔 (cranes.js)
 * 远景仙鹤沿随机曲线轨迹飞行，翅膀徐徐扇动
 * ============================================================= */

export function initCranes() {
    const canvas = document.getElementById('craneCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const DPR = window.devicePixelRatio || 1;

    let width = 0;
    let height = 0;
    let cranes = [];
    const COUNT = 3;

    // 仙鹤剪影颜色（白鹤，在深黛遮罩之上清晰可见）
    const CRANE_COLOR = 'rgba(255, 255, 255, 0.9)';

    function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        canvas.width = width * DPR;
        canvas.height = height * DPR;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function createCrane() {
        const dir = Math.random() < 0.5 ? 1 : -1;
        return {
            // 初始位置在屏幕内可见区域（远景上部）
            x: width * (0.15 + Math.random() * 0.7),
            y: height * (0.1 + Math.random() * 0.4),
            angle: dir * (Math.random() * 0.5 + 0.15),
            speed: 0.6 + Math.random() * 0.7,        // 每帧前进像素
            turnRate: 0.004 + Math.random() * 0.004, // 随机转向速率
            waveFreq: 0.4 + Math.random() * 0.5,     // 起伏频率
            waveAmp: 0.6 + Math.random() * 0.6,      // 起伏幅度
            phase: Math.random() * Math.PI * 2,      // 随机相位
            flapSpeed: 0.12 + Math.random() * 0.08,  // 翅膀扇动速度
            scale: 1.0 + Math.random() * 0.7,        // 体型（稍大更明显）
            time: Math.random() * 100,
        };
    }

    function init() {
        resize();
        cranes = Array.from({ length: COUNT }, createCrane);
    }

    function updateCrane(c, dt) {
        // 1) 沿当前朝向匀速前进
        c.x += Math.cos(c.angle) * c.speed * dt;
        c.y += Math.sin(c.angle) * c.speed * dt;

        // 2) 随机缓慢转向，产生蜿蜒曲线
        c.angle += (Math.random() - 0.5) * c.turnRate * dt;

        // 3) 正弦起伏，让轨迹上下波动
        c.y += Math.sin(c.time * c.waveFreq + c.phase) * c.waveAmp * dt;

        c.time += dt;

        // 飞出屏幕后，从另一侧随机重新进入
        const margin = 150;
        if (c.x < -margin || c.x > width + margin || c.y < -margin || c.y > height + margin) {
            const dir = Math.random() < 0.5 ? 1 : -1;
            c.angle = dir * (Math.random() * 0.5 + 0.15);
            c.x = Math.random() < 0.5 ? -80 : width + 80;
            c.y = height * (0.12 + Math.random() * 0.45);
            c.phase = Math.random() * Math.PI * 2;
        }
    }

    // 绘制一只仙鹤（面向右，通过 scaleX 翻转朝向）
    function drawCrane(c) {
        const flap = Math.sin(c.time * c.flapSpeed) * 0.7;
        const dir = c.angle >= 0 ? 1 : -1;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        ctx.scale(c.scale * dir, c.scale);

        ctx.strokeStyle = CRANE_COLOR;
        ctx.fillStyle = CRANE_COLOR;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';

        // 身体（细长椭圆）
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // 长颈 + 头 + 尖嘴
        ctx.beginPath();
        ctx.moveTo(11, -2);
        ctx.quadraticCurveTo(17, -9, 22, -6);
        ctx.lineTo(29, -8);
        ctx.moveTo(22, -6);
        ctx.lineTo(29, -4);
        ctx.stroke();

        // 双翼（上下扇动）
        ctx.beginPath();
        ctx.moveTo(-2, -3);
        ctx.quadraticCurveTo(2, -16 - flap * 9, 14, -18 - flap * 11);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.quadraticCurveTo(-3, -12 - flap * 6, 7, -14 - flap * 8);
        ctx.stroke();

        ctx.restore();
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        cranes.forEach((c) => {
            updateCrane(c, 1);
            drawCrane(c);
        });

        requestAnimationFrame(draw);
    }

    // 尊重系统减弱动效偏好
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    init();
    window.addEventListener('resize', init, { passive: true });
    draw();
}

initCranes();
