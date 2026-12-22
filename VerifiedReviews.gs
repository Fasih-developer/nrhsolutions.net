// Add to the existing Apps Script project. Keep doGet and submitReview there.
function verifiedReviews_() {
  const json = value => ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
  try {
    const settings = PropertiesService.getScriptProperties();
    const sheet = SpreadsheetApp.openById(settings.getProperty('REVIEWS_SHEET_ID'))
      .getSheetByName(settings.getProperty('REVIEWS_TAB'));
    const [headers, ...rows] = sheet.getDataRange().getDisplayValues();
    const labels = headers.map(value => value.trim().toLowerCase());
    const column = (...aliases) => {
      const matches = labels.reduce((result, label, i) => {
        if (aliases.includes(label)) result.push(i);
        return result;
      }, []);
      if (matches.length !== 1) throw new Error('Check column for ' + aliases[0]);
      return matches[0];
    };
    const name = column('name', 'customer name', 'your name', 'full name');
    const service = column('service', 'service received', 'service type');
    const rating = column('rating', 'star rating', 'stars');
    const review = column('review', 'written review', 'your review', 'testimonial');
    const status = column('status', 'approval status');
    const clean = value => value.trim().replace(/[^\s@]+@[^\s@]+/g, '[email removed]');
    const testimonials = [];
    // The form appends new submissions to the bottom of the sheet.
    for (const row of rows.reverse()) {
      if (row[status].trim() !== 'Verified') continue;
      const stars = Number(row[rating]);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !row[review].trim()) continue;
      testimonials.push({
        name: clean(row[name]), service: clean(row[service]),
        rating: stars, review: clean(row[review]), status: 'Verified'
      });
    }
    return json({ testimonials });
  } catch (error) {
    console.error(error.message);
    return json({ success: false });
  }
}
