/* ==========================================================================
   LeBron James — Interações do site
   - Header (estado ao rolar + barra de progresso)
   - Menu mobile acessível
   - Animações de entrada (IntersectionObserver)
   - Contadores animados
   - Fachada de vídeo YouTube (carrega o player só ao clicar)
   - Filtros da galeria de títulos
   - Tabela de estatísticas: filtro por equipe + ordenação por coluna
   - Gráfico de pontos por temporada
   - Botão voltar ao topo + ano do rodapé
   ========================================================================== */
(() => {
    'use strict';

    const doc = document;
    const $ = (sel, ctx = doc) => ctx.querySelector(sel);
    const $$ = (sel, ctx = doc) => Array.from(ctx.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsIO = 'IntersectionObserver' in window;
    const nf = new Intl.NumberFormat('pt-BR');

    /* ---------------------------------------------------------------------
       1. Header: estado ao rolar, progresso de leitura e botão "voltar ao topo"
       --------------------------------------------------------------------- */
    const header = $('.site-header');
    const progressBar = $('#scroll-progress');
    const fabTop = $('.fab-top');

    const onScroll = () => {
        const y = window.scrollY || window.pageYOffset;
        if (header) header.classList.toggle('is-scrolled', y > 24);
        if (fabTop) fabTop.classList.toggle('is-visible', y > 640);
        if (progressBar) {
            const max = doc.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
            progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
    };

    if (header || progressBar || fabTop) {
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                onScroll();
                ticking = false;
            });
        }, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        onScroll();
    }

    if (fabTop) {
        fabTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    /* ---------------------------------------------------------------------
       2. Menu mobile
       --------------------------------------------------------------------- */
    const navToggle = $('.nav-toggle');
    const primaryNav = $('#primary-nav');

    if (navToggle && primaryNav) {
        const closeNav = () => {
            navToggle.setAttribute('aria-expanded', 'false');
            navToggle.setAttribute('aria-label', 'Abrir menu');
            primaryNav.classList.remove('is-open');
            doc.body.classList.remove('nav-open');
        };
        const openNav = () => {
            navToggle.setAttribute('aria-expanded', 'true');
            navToggle.setAttribute('aria-label', 'Fechar menu');
            primaryNav.classList.add('is-open');
            doc.body.classList.add('nav-open');
        };

        navToggle.addEventListener('click', () => {
            const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
            if (isOpen) closeNav();
            else openNav();
        });

        primaryNav.addEventListener('click', (e) => {
            if (e.target.closest('a')) closeNav();
        });

        doc.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
                closeNav();
                navToggle.focus();
            }
        });

        doc.addEventListener('click', (e) => {
            if (navToggle.getAttribute('aria-expanded') !== 'true') return;
            if (!e.target.closest('.site-header')) closeNav();
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 980) closeNav();
        }, { passive: true });
    }

    /* ---------------------------------------------------------------------
       3. Reveal on scroll
       --------------------------------------------------------------------- */
    const revealEls = $$('[data-reveal]');
    if (revealEls.length) {
        if (reduceMotion || !supportsIO) {
            revealEls.forEach(el => el.classList.add('is-visible'));
        } else {
            const revealObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                });
            }, { threshold: 0.08, rootMargin: '0px 0px -3% 0px' });
            revealEls.forEach(el => revealObserver.observe(el));
        }
    }

    /* ---------------------------------------------------------------------
       4. Contadores animados
       --------------------------------------------------------------------- */
    const formatCount = (value, el) => {
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const prefix = el.dataset.prefix || '';
        if (decimals > 0) {
            return prefix + value.toFixed(decimals).replace('.', ',') + suffix;
        }
        return prefix + nf.format(Math.round(value)) + suffix;
    };

    const animateCount = (el) => {
        const target = parseFloat(el.dataset.count);
        if (!Number.isFinite(target)) return;
        if (reduceMotion) {
            el.textContent = formatCount(target, el);
            return;
        }
        const duration = 1500;
        const start = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
            el.textContent = formatCount(target * eased, el);
            if (t < 1) window.requestAnimationFrame(tick);
            else el.textContent = formatCount(target, el);
        };
        window.requestAnimationFrame(tick);
    };

    const counterEls = $$('[data-count]');
    if (counterEls.length) {
        counterEls.forEach(el => {
            if (!el.dataset.countReady) {
                el.dataset.countReady = '1';
                el.textContent = formatCount(parseFloat(el.dataset.count), el);
            }
        });
        if (reduceMotion || !supportsIO) {
            counterEls.forEach(animateCount);
        } else {
            const counterObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    animateCount(entry.target);
                    obs.unobserve(entry.target);
                });
            }, { threshold: 0.45 });
            counterEls.forEach(el => counterObserver.observe(el));
        }
    }

    /* ---------------------------------------------------------------------
       5. Vídeos: fachada com thumbnail (só carrega o iframe ao clicar)
       --------------------------------------------------------------------- */
    $$('.video-card').forEach(card => {
        const facade = $('.video-facade', card);
        if (!facade) return;
        facade.addEventListener('click', () => {
            const id = card.dataset.video;
            if (!id) return;
            const iframe = doc.createElement('iframe');
            iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
            iframe.title = facade.dataset.title || card.dataset.title || 'Vídeo do YouTube';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            iframe.loading = 'eager';
            facade.remove();
            card.appendChild(iframe);
            iframe.focus({ preventScroll: true });
        });
    });

    /* ---------------------------------------------------------------------
       6. Filtros (galeria de títulos)
       --------------------------------------------------------------------- */
    $$('[data-filter-group]').forEach(group => {
        const buttons = $$('[data-filter]', group);
        const targetName = group.dataset.filterGroup;
        const targets = $$(`[data-filter-target="${targetName}"] [data-category]`);

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter;
                buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
                targets.forEach(section => {
                    const match = filter === 'all' || section.dataset.category === filter;
                    if (match) {
                        section.hidden = false;
                        section.classList.remove('is-entering');
                        // força o navegador a reiniciar a animação
                        void section.offsetWidth;
                        section.classList.add('is-entering');
                    } else {
                        section.hidden = true;
                        section.classList.remove('is-entering');
                    }
                });
            });
        });
    });

    /* ---------------------------------------------------------------------
       7. Estatísticas: tabela (filtro + ordenação) e gráfico
       --------------------------------------------------------------------- */
    const statsTable = $('#stats-table');
    if (statsTable) {
        const tbody = $('#stats-body');
        const careerRow = $('.row-career', tbody);
        const allRows = $$('tr', tbody).filter(tr => tr !== careerRow);
        const filterButtons = $$('[data-team-filter]');
        const sortButtons = $$('.th-sort', statsTable);
        const chart = $('#chart');
        const chartScroll = $('.chart-scroll');
        const avgLine = $('#chart-avg');

        const parseNum = (txt) => parseFloat(String(txt).trim().replace(',', '.'));
        const data = allRows.map(tr => {
            const c = tr.cells;
            return {
                tr,
                team: tr.dataset.team || '',
                season: c[0].textContent.trim(),
                games: parseNum(c[2].textContent),
                min: parseNum(c[3].textContent),
                pts: parseNum(c[4].textContent),
                reb: parseNum(c[5].textContent),
                ast: parseNum(c[6].textContent),
                fg: parseNum(c[7].textContent),
                tp: parseNum(c[8].textContent),
            };
        });

        const state = { team: 'all', key: 'season', dir: 'desc' };
        const SCALE_MAX = 34;

        const fmtNum = (n, decimals = 1) => n.toLocaleString('pt-BR', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        });

        const applySort = () => {
            const sorted = data.slice().sort((a, b) => {
                const va = a[state.key];
                const vb = b[state.key];
                let cmp;
                if (state.key === 'season') cmp = va.localeCompare(vb);
                else cmp = va - vb;
                return state.dir === 'asc' ? cmp : -cmp;
            });
            sorted.forEach(item => tbody.insertBefore(item.tr, careerRow));
            // mantém a linha "Carreira" sempre por último
            tbody.appendChild(careerRow);
        };

        const applyFilter = () => {
            data.forEach(item => {
                item.tr.hidden = state.team !== 'all' && item.team !== state.team;
            });
            if (careerRow) careerRow.hidden = false;
        };

        // Gráfico -----------------------------------------------------------
        let chartVisible = reduceMotion || !supportsIO;

        const renderChart = () => {
            if (!chart) return;
            chart.innerHTML = '';
            const rows = data
                .filter(item => state.team === 'all' || item.team === state.team)
                .slice()
                .sort((a, b) => a.season.localeCompare(b.season));

            rows.forEach((item, index) => {
                const col = doc.createElement('button');
                col.type = 'button';
                col.className = 'chart-col';
                const seasonLabel = item.season.replace('-', '–');
                col.setAttribute('aria-label', `Temporada ${seasonLabel}: ${fmtNum(item.pts)} pontos por jogo`);

                const bar = doc.createElement('span');
                bar.className = `bar bar--${item.team}`;
                bar.style.setProperty('--h', Math.min(100, (item.pts / SCALE_MAX) * 100).toFixed(1));
                bar.style.setProperty('--d', `${Math.min(index * 26, 620)}ms`);

                const tip = doc.createElement('span');
                tip.className = 'bar-tip';
                const tipText = doc.createTextNode(`${seasonLabel} · `);
                const tipStrong = doc.createElement('b');
                tipStrong.textContent = `${fmtNum(item.pts)} pts`;
                tip.append(tipText, tipStrong);

                const label = doc.createElement('span');
                label.className = 'bar-label';
                label.textContent = item.season.slice(5, 7);

                bar.append(tip, label);
                col.appendChild(bar);
                chart.appendChild(col);
            });

            if (avgLine) {
                avgLine.classList.toggle('is-hidden', state.team !== 'all');
                chart.appendChild(avgLine);
            }

            chart.classList.remove('is-ready');
            if (chartVisible) {
                window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => chart.classList.add('is-ready'));
                });
            }
        };

        if (chart && supportsIO && !reduceMotion) {
            const chartObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    chartVisible = true;
                    chart.classList.add('is-ready');
                    obs.unobserve(entry.target);
                });
            }, { threshold: 0.2 });
            chartObserver.observe(chart);
        }

        // Eventos da tabela --------------------------------------------------
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const team = btn.dataset.teamFilter || 'all';
                if (state.team === team) return;
                state.team = team;
                filterButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
                applyFilter();
                renderChart();
            });
        });

        sortButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.sort;
                if (!key) return;
                if (state.key === key) {
                    state.dir = state.dir === 'asc' ? 'desc' : 'asc';
                } else {
                    state.key = key;
                    state.dir = key === 'season' ? 'desc' : 'desc';
                }
                $$('th', statsTable).forEach(th => th.setAttribute('aria-sort', 'none'));
                const th = btn.closest('th');
                if (th) th.setAttribute('aria-sort', state.dir === 'asc' ? 'ascending' : 'descending');
                applySort();
            });
        });

        // Estado inicial
        renderChart();
    }

    /* ---------------------------------------------------------------------
       8. Ano automático no rodapé
       --------------------------------------------------------------------- */
    $$('[data-year]').forEach(el => {
        el.textContent = String(new Date().getFullYear());
    });
})();
