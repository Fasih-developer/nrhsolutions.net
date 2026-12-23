(() => {
    const endpoint = new URL(
        document.querySelector('.reviews-invite a').href
    );

    endpoint.searchParams.set('action', 'getTestimonials');

    const grid = document.querySelector('#reviews');
    const status = document.querySelector('#review-status');
    const more = document.querySelector('#review-more');
    const retry = document.querySelector('#review-retry');

    const batchSize = 6;
    let reviews = [];

    // Sanitize customer-submitted content
    function publicText(value) {
        if (typeof value !== 'string') return '';

        return value.trim().replace(
            /[^\s@]+@[^\s@]+/g,
            '[email removed]'
        );
    }

    // Google icon and label
    function createGoogleBadge() {
        const badge = document.createElement('div');

        badge.className = 'google-review-badge';

        Object.assign(badge.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            alignSelf: 'flex-end',
            gap: '5px',
            marginTop: 'auto',
            paddingTop: '22px',
            fontFamily: 'Arial, sans-serif',
            fontSize: '12px',
            fontWeight: '500',
            color: '#70757a',
            lineHeight: '1',
            userSelect: 'none',
            whiteSpace: 'nowrap'
        });

        badge.title = 'Review collected through our website and stored in Google Sheets';

        // Multicoloured Google G icon
        const svgNS = 'http://www.w3.org/2000/svg';

        const svg = document.createElementNS(svgNS, 'svg');

        svg.setAttribute('width', '17');
        svg.setAttribute('height', '17');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');

        svg.style.flexShrink = '0';
        svg.style.display = 'block';

        const paths = [
            {
                fill: '#4285F4',
                d: 'M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.76h3.58c2.09-1.92 3.27-4.74 3.27-8.08z'
            },
            {
                fill: '#34A853',
                d: 'M12 23c2.97 0 5.46-.98 7.28-2.67l-3.58-2.76c-.98.66-2.23 1.06-3.7 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
            },
            {
                fill: '#FBBC05',
                d: 'M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
            },
            {
                fill: '#EA4335',
                d: 'M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
            }
        ];

        paths.forEach(({ fill, d }) => {
            const path = document.createElementNS(svgNS, 'path');

            path.setAttribute('fill', fill);
            path.setAttribute('d', d);

            svg.appendChild(path);
        });

        const label = document.createElement('span');

        label.textContent = 'Google';

        Object.assign(label.style, {
            fontSize: '12px',
            fontWeight: '500',
            color: '#70757a',
            letterSpacing: '0.1px'
        });

        badge.append(svg, label);

        return badge;
    }

    // Create testimonial card
    function card({ name, service, rating, review }) {
        const article = document.createElement('article');

        article.tabIndex = -1;

        // Keep badge aligned at the bottom
        Object.assign(article.style, {
            display: 'flex',
            flexDirection: 'column',
            minWidth: '0'
        });

        // Customer name
        const heading = document.createElement('h2');

        heading.textContent = publicText(name) || 'Customer';

        // Service received
        const category = document.createElement('p');

        category.textContent = publicText(service);

        // Star rating
        const stars = document.createElement('div');

        stars.className = 'review-stars';

        stars.setAttribute('role', 'img');

        stars.setAttribute(
            'aria-label',
            rating + ' out of 5 stars'
        );

        stars.textContent =
            '★'.repeat(rating) +
            '☆'.repeat(5 - rating);

        // Written review
        const quote = document.createElement('blockquote');

        quote.textContent = publicText(review);

        // Bottom-right Google badge
        const googleBadge = createGoogleBadge();

        article.append(
            heading,
            category,
            stars,
            quote,
            googleBadge
        );

        return article;
    }

    // Display six testimonials at a time
    function showBatch() {
        const start = grid.childElementCount;

        grid.append(
            ...reviews
                .slice(start, start + batchSize)
                .map(card)
        );

        const count = grid.childElementCount;

        more.hidden = count >= reviews.length;

        status.textContent = count
            ? `Showing ${count} of ${reviews.length} verified reviews`
            : 'No verified reviews yet.';

        if (start) {
            grid.children[start].focus();
        }
    }

    // Fetch testimonials from Google Apps Script
    async function load() {
        retry.hidden = more.hidden = true;

        grid.setAttribute('aria-busy', 'true');

        status.textContent = 'Loading verified reviews…';

        const controller = new AbortController();

        const timer = setTimeout(
            () => controller.abort(),
            15000
        );

        try {
            const response = await fetch(endpoint, {
                cache: 'no-store',
                credentials: 'omit',
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error('Feed unavailable');
            }

            const data = await response.json();

            const rows = Array.isArray(data)
                ? data
                : data?.testimonials;

            if (!Array.isArray(rows) || data.success === false) {
                throw new Error('Invalid feed');
            }

            reviews = rows.filter(
                row =>
                    row?.status === 'Verified' &&
                    /^[1-5]$/.test(String(row.rating)) &&
                    publicText(row.review)
            );

            showBatch();

        } catch {
            status.textContent =
                'We couldn’t load reviews right now. Please try again.';

            retry.hidden = false;

        } finally {
            clearTimeout(timer);

            grid.setAttribute('aria-busy', 'false');
        }
    }

    // Event listeners
    more.addEventListener('click', showBatch);

    retry.addEventListener('click', load);

    // Initial loading
    load();
})();