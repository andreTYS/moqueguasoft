/*
 * Asistente guiado por botones para el sitio público.
 * 100% cliente: no llama a ninguna API ni servicio de IA, solo recorre
 * un árbol fijo de preguntas/respuestas definido aquí mismo.
 */
(function () {
    var root = document.getElementById('msAssistant');
    if (!root) return;

    var whatsapp = root.getAttribute('data-whatsapp') || '';
    var toggle = document.getElementById('msAssistantToggle');
    var panel = document.getElementById('msAssistantPanel');
    var closeBtn = document.getElementById('msAssistantClose');
    var body = document.getElementById('msAssistantBody');
    var options = document.getElementById('msAssistantOptions');

    var TREE = {
        start: {
            message: '¡Hola! 👋 Soy el asistente de Moquegua Soft. ¿En qué te puedo ayudar?',
            options: [
                { label: 'Ver servicios', next: 'servicios' },
                { label: 'Cotizar un proyecto', next: 'cotizar' },
                { label: 'Ver proyectos realizados', href: '/proyectos' },
                { label: 'Hablar con una persona', next: 'persona' }
            ]
        },
        servicios: {
            message: 'Trabajamos en: Sistemas ERP, Desarrollo Web, CMS a Medida, Software a Medida, Automatización de Procesos, Seguridad Informática y Consultoría TI. ¿Quieres el detalle de alguno?',
            options: [
                { label: 'Sistemas ERP', next: 'erp' },
                { label: 'Desarrollo Web', next: 'web' },
                { label: 'Automatización', next: 'automatizacion' },
                { label: 'Ver todos los servicios', href: '/servicios' },
                { label: '⬅ Volver al inicio', next: 'start' }
            ]
        },
        erp: {
            message: 'Nuestro ERP te da control de ingresos, gastos, clientes, proyectos, cotizaciones y suscripciones en un solo panel, hecho a la medida de tu negocio.',
            options: [
                { label: 'Cotizar este servicio', next: 'cotizar' },
                { label: '⬅ Volver a servicios', next: 'servicios' }
            ]
        },
        web: {
            message: 'Diseñamos y desarrollamos sitios web y landing pages rápidas, responsivas y optimizadas para buscadores, con un panel (CMS) para que edites el contenido tú mismo.',
            options: [
                { label: 'Cotizar este servicio', next: 'cotizar' },
                { label: '⬅ Volver a servicios', next: 'servicios' }
            ]
        },
        automatizacion: {
            message: 'Conectamos tus herramientas para automatizar tareas repetitivas: notificaciones, reportes, cobros, recordatorios y más.',
            options: [
                { label: 'Cotizar este servicio', next: 'cotizar' },
                { label: '⬅ Volver a servicios', next: 'servicios' }
            ]
        },
        cotizar: {
            message: 'Para darte un precio justo necesitamos conocer un poco tu proyecto. Lo más rápido es escribirnos directo y te respondemos con una propuesta clara.',
            options: (function () {
                var opts = [];
                if (whatsapp) opts.push({ label: 'Escribir por WhatsApp', action: 'whatsapp' });
                opts.push({ label: 'Ir al formulario de contacto', href: '/contacto' });
                opts.push({ label: '⬅ Volver al inicio', next: 'start' });
                return opts;
            })()
        },
        persona: {
            message: 'Con gusto. Puedes escribirnos por WhatsApp o dejarnos tu mensaje en el formulario de contacto — te respondemos a la brevedad.',
            options: (function () {
                var opts = [];
                if (whatsapp) opts.push({ label: 'Escribir por WhatsApp', action: 'whatsapp' });
                opts.push({ label: 'Ir al formulario de contacto', href: '/contacto' });
                opts.push({ label: '⬅ Volver al inicio', next: 'start' });
                return opts;
            })()
        }
    };

    function scrollToBottom() {
        body.scrollTop = body.scrollHeight;
    }

    function addBubble(text, who) {
        var bubble = document.createElement('div');
        bubble.className = 'ms-assistant__bubble ms-assistant__bubble--' + who;
        bubble.textContent = text;
        body.appendChild(bubble);
        scrollToBottom();
    }

    function renderOptions(list) {
        options.innerHTML = '';
        list.forEach(function (opt) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ms-assistant__option';
            btn.textContent = opt.label;
            btn.addEventListener('click', function () { chooseOption(opt); });
            options.appendChild(btn);
        });
    }

    function showNode(nodeId) {
        var node = TREE[nodeId];
        if (!node) return;
        addBubble(node.message, 'bot');
        renderOptions(node.options);
    }

    function chooseOption(opt) {
        addBubble(opt.label, 'user');
        if (opt.action === 'whatsapp' && whatsapp) {
            window.open('https://wa.me/' + whatsapp, '_blank', 'noopener');
            return;
        }
        if (opt.href) {
            window.location.href = opt.href;
            return;
        }
        if (opt.next) {
            setTimeout(function () { showNode(opt.next); }, 300);
        }
    }

    var started = false;
    function openPanel() {
        panel.hidden = false;
        toggle.classList.add('is-open');
        if (!started) {
            started = true;
            showNode('start');
        }
        scrollToBottom();
    }

    function closePanel() {
        panel.hidden = true;
        toggle.classList.remove('is-open');
    }

    toggle.addEventListener('click', function () {
        if (panel.hidden) openPanel(); else closePanel();
    });
    closeBtn.addEventListener('click', closePanel);
})();
