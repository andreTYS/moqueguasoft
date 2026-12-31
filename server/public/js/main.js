// Oculta el spinner de carga sin depender de jQuery, para que nunca se quede
// bloqueando la página si algún script externo falla en cargar.
(function () {
    setTimeout(function () {
        var el = document.getElementById('spinner');
        if (el) el.classList.remove('show');
    }, 300);
})();

// Barra de progreso de scroll, fija en la parte superior.
(function () {
    var bar = document.getElementById('scrollProgress');
    if (!bar) return;
    var onScroll = function () {
        var h = document.documentElement;
        var scrolled = h.scrollTop;
        var max = h.scrollHeight - h.clientHeight;
        bar.style.width = (max > 0 ? (scrolled / max) * 100 : 0) + '%';
    };
    document.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
})();

// Inclinación 3D sutil del mockup del hero, siguiendo el cursor (solo con
// mouse real y si el usuario no pidió reducir animaciones).
(function () {
    var visual = document.getElementById('heroVisual');
    if (!visual) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    visual.style.transformStyle = 'preserve-3d';
    visual.style.transition = 'transform .25s ease';
    visual.style.willChange = 'transform';

    visual.addEventListener('mousemove', function (e) {
        var rect = visual.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        visual.style.transform = 'perspective(1200px) rotateY(' + (x * 10) + 'deg) rotateX(' + (y * -10) + 'deg)';
    });
    visual.addEventListener('mouseleave', function () {
        visual.style.transform = 'perspective(1200px) rotateY(0deg) rotateX(0deg)';
    });
})();

// Nav: fondo con blur al hacer scroll + menú móvil (vanilla JS, sin jQuery).
(function () {
    var nav = document.getElementById('msNav');
    var toggle = document.getElementById('navToggle');
    var mobile = document.getElementById('navMobile');

    if (nav) {
        var onScroll = function () {
            nav.classList.toggle('is-scrolled', window.scrollY > 12);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }
    if (toggle && mobile) {
        toggle.addEventListener('click', function () {
            mobile.classList.toggle('show');
            var icon = toggle.querySelector('i');
            if (icon) icon.className = mobile.classList.contains('show') ? 'fas fa-xmark' : 'fas fa-bars';
        });
    }
})();

// Hero: si hay más de un slide activo, va alternando título/subtítulo (y el
// mockup visual correspondiente) con fundido.
(function () {
    var root = document.getElementById('heroSlides');
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll('.hero__slide'));
    var dots = Array.prototype.slice.call(document.querySelectorAll('#heroDots button'));
    var mockGroups = Array.prototype.slice.call(document.querySelectorAll('#heroVisual .hero__mock-group'));
    if (slides.length < 2) return;

    var current = 0;
    function show(i) {
        slides.forEach(function (s, idx) {
            s.style.opacity = idx === i ? '1' : '0';
            s.style.position = idx === i ? 'relative' : 'absolute';
            s.style.pointerEvents = idx === i ? 'auto' : 'none';
        });
        if (mockGroups.length) {
            var mi = i % mockGroups.length;
            mockGroups.forEach(function (g, idx) { g.style.opacity = idx === mi ? '1' : '0'; });
        }
        dots.forEach(function (d, idx) { d.classList.toggle('active', idx === i); });
        current = i;
    }
    dots.forEach(function (d, idx) {
        d.addEventListener('click', function () { show(idx); restart(); });
    });

    var timer;
    function restart() {
        clearInterval(timer);
        timer = setInterval(function () { show((current + 1) % slides.length); }, 6000);
    }
    show(0);
    restart();
})();

// Aparición suave al hacer scroll (IntersectionObserver, sin dependencias).
(function () {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-visible'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
})();

(function ($) {
    "use strict";
    if (!$) return;

    // Back to top
    $(window).scroll(function () {
        if ($(this).scrollTop() > 200) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function (e) {
        e.preventDefault();
        $('html, body').animate({ scrollTop: 0 }, 800, 'easeInOutExpo');
        return false;
    });

    // Contadores animados (waypoints)
    if ($.fn.waypoint) {
        $('.stat__value').each(function () {
            var $this = $(this);
            $this.waypoint(function () {
                var target = parseInt($this.attr('data-count') || $this.text(), 10) || 0;
                $({ Counter: 0 }).animate({ Counter: target }, {
                    duration: 1600,
                    easing: 'swing',
                    step: function () { $this.text(Math.ceil(this.Counter)); },
                    complete: function () { $this.text(target); }
                });
            }, { offset: '90%' });
        });
    }

    // Flechas del carrusel de testimonios (scroll-snap nativo)
    var $row = $('.quote-row');
    if ($row.length) {
        $('.quote-nav [data-dir]').on('click', function () {
            var dir = $(this).data('dir');
            var card = $row.find('.quote-card').first();
            var step = (card.outerWidth() || 360) + 20;
            $row.animate({ scrollLeft: $row.scrollLeft() + (dir === 'next' ? step : -step) }, 400);
        });
    }
})(window.jQuery);
