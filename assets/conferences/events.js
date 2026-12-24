// Group by local dates before building the page outline.
(() => {
  const upcomingSection = document.getElementById('upcoming-events-section');
  const upcomingList = document.getElementById('upcoming-events-list');

  const pastTalksSection = document.getElementById('past-talks-section');
  const pastTalksHeading = document.getElementById('past-talks-heading');
  const pastTalksList = document.getElementById('past-talks-list');

  const organizedSection = document.getElementById('organized-events-section');
  const organizedList = document.getElementById('organized-events-list');

  if (
    !upcomingSection ||
    !upcomingList ||
    !pastTalksSection ||
    !pastTalksHeading ||
    !pastTalksList ||
    !organizedSection ||
    !organizedList
  ) {
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parseDate = (value) => {
    if (!value) return null;

    const parts = String(value).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;

    const [y, m, d] = parts;
    const date = new Date(y, m - 1, d);
    date.setHours(0, 0, 0, 0);

    return date;
  };

  const upcoming = [];
  const pastTalks = [];
  const organizedEvents = [];

  document.querySelectorAll('.event-source-item').forEach((item) => {
    const kind = item.dataset.kind;
    const start = parseDate(item.dataset.start);
    const end = parseDate(item.dataset.end);
    const clone = item;

    clone.classList.remove('event-source-item');

    const ongoingBadge = clone.querySelector('.ongoing-badge');

    const isUpcoming = start && start > today;
    const isOngoing = start && start <= today && end && end >= today;

    if (isUpcoming) {
      ongoingBadge?.remove();

      upcoming.push({
        node: clone,
        sortDate: start,
      });
    } else {
      if (isOngoing) {
        ongoingBadge?.classList.remove('hidden');
      } else {
        ongoingBadge?.remove();
      }

      const event = {
        node: clone,
        sortDate: end || start || new Date(0),
      };

      if (kind === 'organized') {
        organizedEvents.push(event);
      } else {
        pastTalks.push(event);
      }
    }
  });

  document.getElementById('event-source').hidden = true;
  upcoming.sort((a, b) => a.sortDate - b.sortDate);
  pastTalks.sort((a, b) => b.sortDate - a.sortDate);
  organizedEvents.sort((a, b) => b.sortDate - a.sortDate);

  upcoming.forEach((event) => {
    upcomingList.appendChild(event.node);
  });

  pastTalks.forEach((event) => {
    pastTalksList.appendChild(event.node);
  });

  organizedEvents.forEach((event) => {
    organizedList.appendChild(event.node);
  });

  const hasUpcoming = upcomingList.children.length > 0;
  const hasPastTalks = pastTalksList.children.length > 0;
  const hasOrganizedEvents = organizedList.children.length > 0;

  upcomingSection.classList.toggle('hidden', !hasUpcoming);
  pastTalksSection.classList.toggle('hidden', !hasPastTalks);
  organizedSection.classList.toggle('hidden', !hasOrganizedEvents);

  pastTalksHeading.classList.toggle('hidden', !hasUpcoming && !hasOrganizedEvents);

  if (!hasUpcoming && hasPastTalks) {
    pastTalksSection.classList.add('direct-list');
  }
})();

document.addEventListener('click', (e) => {
  const eventButton = e.target.closest('.event-detail-toggle');
  if (eventButton) {
    const panel = eventButton.nextElementSibling;
    if (panel?.classList.contains('event-detail-panel')) {
      panel.hidden = !panel.hidden;
      eventButton.setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
});
