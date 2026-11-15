let allComics = [];

function extractYear(infoText) {
    const match = String(infoText || '').match(/\b(19\d{2}|20\d{2})\b/);
    return match ? Number(match[1]) : null;
}

async function loadComics() {
    const container = document.getElementById('comics-list');
    const template = document.getElementById('comics-template');
    const status = document.getElementById('comics-status');
    const eraFilter = document.getElementById('comics-era-filter');
    const calcStats = document.getElementById('comics-calc-stats');

    if (!container || !template) return;

    try {
        const response = await fetch('./comics.json');
        if (!response.ok) {
            throw new Error(`Cannot load JSON: HTTP ${response.status}`);
        }
        const comics = await response.json();
        if (!Array.isArray(comics)) {
            throw new Error('No comics array in comics.json.');
        }

        allComics = comics;
        renderComicsList(allComics, container, template, status, calcStats);

        if (eraFilter) {
            eraFilter.addEventListener('change', () => {
                const era = eraFilter.value;
                const filtered = allComics.filter((comic) => {
                    const year = extractYear(comic.info);
                    if (era === 'classic') return year !== null && year < 2000;
                    if (era === 'modern') return year !== null && year >= 2000;
                    return true;
                });
                renderComicsList(filtered, container, template, status, calcStats);
            });
        }
    } catch (error) {
        console.error(error);
        if (status) {
            status.classList.remove('alert-info');
            status.classList.add('alert-danger');
            status.textContent = 'Cannot load comics.json. Make sure you are running on a local server.';
            status.classList.remove('d-none');
        }
    }
}

function renderComicsList(comics, container, template, status, calcStats) {
    const STORAGE_KEY = 'multiverse_reading_list';
    let savedIds = new Set();
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        savedIds = new Set(saved.map((item) => String(item.id)));
    } catch (error) {
        console.error('Cannot read reading list from localStorage:', error);
    }

    const years = comics.map((c) => extractYear(c.info)).filter((y) => y !== null);
    if (calcStats) {
        if (years.length > 0) {
            const minYear = Math.min(...years);
            const maxYear = Math.max(...years);
            const avgYear = Math.round(years.reduce((sum, y) => sum + y, 0) / years.length);
            calcStats.textContent = `Showing ${comics.length} of ${allComics.length} essential arcs • Span: ${minYear}–${maxYear} • Avg Release Year: ${avgYear}`;
        } else {
            calcStats.textContent = `Showing 0 of ${allComics.length} essential arcs`;
        }
    }

    const cards = document.createDocumentFragment();
    for (const comic of comics) {
        const card = template.content.cloneNode(true);
        card.firstElementChild.id = comic.id;
        const image = card.querySelector('img');
        image.src = comic.image;
        image.alt = comic.alt || `${comic.title} comic cover`;

        const badge = card.querySelector('[data-field="universe"]');
        badge.textContent = comic.universe;
        badge.classList.add(comic.universe === 'Marvel' ? 'bg-danger' : 'bg-primary');

        card.querySelector('[data-field="title"]').textContent = comic.title;
        card.querySelector('[data-field="info"]').textContent = comic.info;

        const btn = card.querySelector('[data-field="toggleBtn"]');
        btn.dataset.id = comic.id;
        btn.dataset.title = comic.title;
        btn.dataset.universe = comic.universe;
        btn.dataset.image = comic.image;
        btn.dataset.info = comic.info;

        const isAdded = savedIds.has(String(comic.id));
        if (isAdded) {
            btn.classList.remove('btn-outline-secondary', 'btn-outline');
            btn.classList.add('btn-danger');
            btn.innerHTML = '<i class="bi bi-trash me-1"></i>Remove';
        } else {
            btn.classList.remove('btn-danger', 'btn-outline');
            btn.classList.add('btn-outline-secondary');
            btn.innerHTML = '<i class="bi bi-bookmark-plus me-1"></i>Add to Reading List';
        }
        cards.append(card);
    }

    container.replaceChildren(cards);

    const linkedComic = document.getElementById(location.hash.slice(1));
    if (linkedComic && container.contains(linkedComic)) {
        linkedComic.scrollIntoView({ block: 'start', inline: 'nearest' });
    }

    if (status) {
        status.className = 'alert alert-warning';
        status.textContent = comics.length ? '' : 'No comics found for the selected era.';
        status.classList.toggle('d-none', comics.length > 0);
    }

    if (window.jQuery && comics.length > 0) {
        window.jQuery(container).find('.card').hide().stop(true, true).fadeIn(220);
    }

    document.dispatchEvent(new CustomEvent('comics:loaded'));
}

loadComics();
