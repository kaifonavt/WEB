let allHeroes = [];

async function loadHeroes() {
    const container = document.getElementById('heroes-list');
    const template = document.getElementById('hero-template');
    const status = document.getElementById('heroes-status');
    const searchInput = document.getElementById('hero-search');
    const tagSelect = document.getElementById('hero-tag-filter');
    const resetBtn = document.getElementById('hero-reset-btn');
    const statsBadge = document.getElementById('heroes-stats');

    if (!container || !template || !status) return;

    try {
        const response = await fetch('./hero-card.json');
        if (!response.ok) {
            throw new Error(`Cannot load JSON: HTTP ${response.status}`);
        }

        const heroes = await response.json();
        if (!Array.isArray(heroes)) {
            throw new Error('No heroes array in hero-card.json.');
        }

        allHeroes = heroes;
        populateTagOptions(allHeroes, tagSelect);
        renderHeroCards(allHeroes, container, template, status, statsBadge);

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                if ( validateHeroSearch(searchInput) ) {
                    applyHeroFilters(container, template, status, statsBadge);
                }
            });
        }

        if (tagSelect) {
            tagSelect.addEventListener('change', () => {
                applyHeroFilters(container, template, status, statsBadge);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                setTimeout(() => {
                    if (searchInput) {
                        searchInput.classList.remove('is-invalid');
                        searchInput.removeAttribute('aria-invalid');
                    }
                    applyHeroFilters(container, template, status, statsBadge);
                }, 0);
            });
        }
    } catch (error) {
        console.error(error);
        status.className = 'alert alert-danger';
        status.textContent = 'Cannot load hero-card.json. Make sure you are running on a local or GitHub Pages server.';
        status.hidden = false;
    }
}

function populateTagOptions(heroes, tagSelect) {
    if (!tagSelect) return;
    const tagSet = new Set();
    for (const hero of heroes) {
        for (const tag of hero.tags || []) {
            tagSet.add(tag);
        }
    }
    for (const tag of [...tagSet].sort()) {
        tagSelect.add(new Option(tag, tag));
    }
}

function validateHeroSearch(input) {
    const val = input.value.trim();
    const validPattern = /^[a-zA-Z0-9\s\-'.]*$/;
    const isValid = val.length <= 40 && validPattern.test(val);
    input.classList.toggle('is-invalid', !isValid);
    if (!isValid) {
        input.setAttribute('aria-invalid', 'true');
    } else {
        input.removeAttribute('aria-invalid');
    }
    return isValid;
}

function applyHeroFilters(container, template, status, statsBadge) {
    const query = (document.getElementById('hero-search')?.value || '').trim().toLowerCase();
    const selectedTag = document.getElementById('hero-tag-filter')?.value || 'all';

    const filtered = allHeroes.filter((hero) => {
        const matchesQuery =
            !query ||
            hero.name.toLowerCase().includes(query) ||
            (hero.realName && hero.realName.toLowerCase().includes(query)) ||
            (hero.description && hero.description.toLowerCase().includes(query));
        const matchesTag =
            selectedTag === 'all' ||
            (Array.isArray(hero.tags) && hero.tags.includes(selectedTag));
        return matchesQuery && matchesTag;
    });

    renderHeroCards(filtered, container, template, status, statsBadge);
}

function renderHeroCards(heroes, container, template, status, statsBadge) {
    const cards = document.createDocumentFragment();
    let totalTags = 0;

    for (const hero of heroes) {
        const card = template.content.cloneNode(true);
        const image = card.querySelector('img');
        image.src = hero.image;
        image.alt = hero.alt || `${hero.name} (${hero.realName}) character portrait`;

        card.querySelector('[data-field="name"]').textContent = hero.name;
        card.querySelector('[data-field="realName"]').textContent = hero.realName;
        card.querySelector('[data-field="description"]').textContent = hero.description;

        const tagsContainer = card.querySelector('[data-field="tags"]');
        const heroTags = hero.tags || [];
        totalTags += heroTags.length;

        for (const tag of heroTags) {
            const badge = document.createElement('span');
            badge.className = 'px-2 py-1 border small fw-semibold bg-body-tertiary';
            badge.textContent = tag;
            tagsContainer.append(badge);
        }

        const detailsEl = card.querySelector('[data-field="details"]');
        if (detailsEl) {
            detailsEl.textContent = hero.details;
        }
        cards.append(card);
    }

    container.replaceChildren(cards);

    if (statsBadge) {
        const avgTags = heroes.length ? (totalTags / heroes.length).toFixed(1) : '0.0';
        statsBadge.textContent = `Showing ${heroes.length} / ${allHeroes.length} heroes (Avg ${avgTags} tags)`;
    }

    if (heroes.length === 0) {
        status.className = 'alert alert-warning';
        status.textContent = 'No heroes match your search criteria. Try clearing the filter.';
        status.hidden = false;
    } else {
        status.textContent = '';
        status.hidden = true;
        if (window.jQuery) {
            window.jQuery(container).find('.card').hide().stop(true, true).fadeIn(220);
        }
    }
}

// jQuery slideToggle effect for Hero "Learn more" & smooth scroll
if (window.jQuery) {
    window.jQuery(document).on('click', '.hero-details-toggle', function () {
        const $btn = window.jQuery(this);
        const $details = $btn.siblings('.hero-details-text');
        const isExpanded = $btn.attr('aria-expanded') === 'true';

        $btn.attr('aria-expanded', String(!isExpanded));
        $btn.html(
            !isExpanded
                ? 'Show less <i class="bi bi-chevron-up ms-1"></i>'
                : 'Learn more <i class="bi bi-chevron-down ms-1"></i>'
        );
        $details.stop(true, true).slideToggle(200);
    });

    window.jQuery(document).on('click', '#scroll-to-comics', function (e) {
        const target = document.getElementById('comics-heading');
        if (target) {
            e.preventDefault();
            window.jQuery('html, body').stop(true, false).animate(
                { scrollTop: window.jQuery(target).offset().top - 80 },
                350
            );
        }
    });
}

loadHeroes();
