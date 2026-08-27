/* =============================================================
 * 渝乐盟 · 巴渝修仙宗门 · 仙鹤翱翔 (cranes.js)
 * 远景仙鹤沿随机曲线轨迹飞行（CSS Motion Path / offset-path）
 * 以 仙鹤.png 提取的丹顶鹤精灵图为原型
 * ============================================================= */

// 尊重系统减弱动效偏好
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initCranes() {
    const layer = document.getElementById('craneLayer');
    if (!layer) return;

    // 若浏览器不支持 CSS Motion Path，则静默降级（不注入仙鹤）
    if (!CSS.supports('offset-path', 'path("M 0 0 L 100 100")')) return;

    if (prefersReducedMotion) return;

    const COUNT = 5; // 远景仙鹤数量

    // 生成一条从屏幕一侧到另一侧的随机贝塞尔曲线（单位：vw/vh）
    function randomPath() {
        const fromLeft = Math.random() < 0.5;
        const x0 = fromLeft ? -12 : 112;          // 起点（屏幕外，vw）
        const x1 = fromLeft ? 112 : -12;          // 终点（屏幕外，vw）
        const y0 = 15 + Math.random() * 55;       // 起点高度（远景上部，vh）
        const y1 = 15 + Math.random() * 55;       // 终点高度（vh）
        // 两个随机控制点，产生起伏蜿蜒
        const mx = (x0 + x1) / 2 + (Math.random() - 0.5) * 30;
        const c1y = y0 + (Math.random() - 0.5) * 40;
        const c2y = y1 + (Math.random() - 0.5) * 40;
        return `path("M ${x0}vw ${y0}vh C ${mx}vw ${c1y}vh, ${mx}vw ${c2y}vh, ${x1}vw ${y1}vh")`;
    }

    function createCrane() {
        // 外层：沿 offset-path 飞行
        const wrap = document.createElement('span');
        wrap.className = 'crane';

        // 内层：翅膀扇动（transform 与 offset-path 互不干扰）
        const img = document.createElement('img');
        img.src = '/assets/crane-large.png';
        img.alt = '';
        img.draggable = false;
        img.className = 'crane-body';

        // 远景：体型小，且大小随机（越远越小）
        const size = 34 + Math.random() * 46; // 34px ~ 80px 高

        // 随机飞行参数
        const duration = 18 + Math.random() * 22; // 18s ~ 40s 飞完一条轨迹
        const delay = -Math.random() * duration;  // 负延迟，让仙鹤错峰分布
        const path = randomPath();
        const flapSpeed = 2.4 + Math.random() * 2.2; // 翅膀扇动快慢
        const opacity = 0.55 + Math.random() * 0.4;  // 远景更淡

        img.style.width = 'auto';
        img.style.height = size + 'px';
        wrap.style.offsetPath = path;
        wrap.style.offsetDistance = '0%';
        wrap.style.offsetRotate = 'auto';
        wrap.style.animationDelay = delay + 's';
        wrap.style.opacity = opacity;
        wrap.style.setProperty('--fly-duration', duration + 's');
        img.style.setProperty('--flap-speed', flapSpeed + 's');

        wrap.appendChild(img);
        return wrap;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < COUNT; i++) {
        frag.appendChild(createCrane());
    }
    layer.appendChild(frag);
}

initCranes();
