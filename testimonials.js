(() => {
    const endpoint = new URL(document.querySelector('.reviews-invite a').href);
    endpoint.searchParams.set('action', 'getTestimonials');
    const grid = document.querySelector('#reviews');
    const status = document.querySelector('#review-status');
    const more = document.querySelector('#review-more');
    const retry = document.querySelector('#review-retry');
    const batchSize = 6;
    let reviews = [];

    function publicText(value) {
        if (typeof value !== 'string') return '';
        return value.trim().replace(/[^\s@]+@[^\s@]+/g, '[email removed]');
    }

    function card({ name, service, rating, review }) {
        const article = document.createElement('article');
        article.tabIndex = -1;
        const heading = document.createElement('h2');
        heading.textContent = publicText(name) || 'Customer';
        const category = document.createElement('p');
        category.textContent = publicText(service);
        const stars = document.createElement('div');
        stars.className = 'review-stars';
        stars.setAttribute('role', 'img');
        stars.setAttribute('aria-label', rating + ' out of 5 stars');
        stars.textContent = '★'.repeat(rating) + '☆'.repeat(5 - rating);
        const quote = document.createElement('blockquote');
        quote.textContent = publicText(review);
        article.append(heading, category, stars, quote);
        return article;
    }

    function showBatch() {
        const start = grid.childElementCount;
        grid.append(...reviews.slice(start, start + batchSize).map(card));
        const count = grid.childElementCount;
        more.hidden = count >= reviews.length;
        status.textContent = count
            ? `Showing ${count} of ${reviews.length} verified reviews`
            : 'No verified reviews yet.';
        if (start) grid.children[start].focus();
    }

    async function load() {
        retry.hidden = more.hidden = true;
        grid.setAttribute('aria-busy', 'true');
        status.textContent = 'Loading verified reviews…';
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            const response = await fetch(endpoint, {
                cache: 'no-store', credentials: 'omit', signal: controller.signal
            });
            if (!response.ok) throw new Error('Feed unavailable');
            const data = await response.json();
            const rows = Array.isArray(data) ? data : data?.testimonials;
            if (!Array.isArray(rows) || data.success === false) throw new Error('Invalid feed');
            reviews = rows.filter(row => row?.status === 'Verified'
                && /^[1-5]$/.test(String(row.rating)) && publicText(row.review));
            showBatch();
        } catch {
            status.textContent = 'We couldn’t load reviews right now. Please try again.';
            retry.hidden = false;
        } finally {
            clearTimeout(timer);
            grid.setAttribute('aria-busy', 'false');
        }
    }

    more.addEventListener('click', showBatch);
    retry.addEventListener('click', load);
    load();
})();
