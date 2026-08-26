/* =============================================================
 * 渝乐盟 · 巴渝修仙宗门 · 主逻辑 (main.js)
 * 导航滚动、移动端菜单、卡片入场动画
 * ============================================================= */

document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.getElementById('navbar');
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.querySelector('.nav-links');

    // 1. 导航滚动变实
    const onScroll = () => {
        if (!navbar) return;
        navbar.style.background = window.scrollY > 100
            ? 'rgba(12, 10, 9, 0.95)'
            : 'rgba(12, 10, 9, 0.85)';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 2. 移动端汉堡菜单
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            navLinks.classList.toggle('open');
            const icon = navToggle.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars');
                icon.classList.toggle('fa-times');
            }
        });
        // 点击链接后收起菜单
        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('open');
                const icon = navToggle.querySelector('i');
                if (icon) {
                    icon.classList.add('fa-bars');
                    icon.classList.remove('fa-times');
                }
            });
        });
    }

    // 3. 卡片入场动画 (Intersection Observer)
    const cards = document.querySelectorAll('.peak-card, .treasure-item');
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.1 }
    );

    cards.forEach((card) => {
        card.classList.add('reveal');
        observer.observe(card);
    });
});
