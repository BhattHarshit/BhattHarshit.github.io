// Sort courses into current, upcoming and previous by local date.
document.addEventListener('DOMContentLoaded', () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const currentList = document.getElementById('current-list');
  const upcomingList = document.getElementById('upcoming-list');
  const previousList = document.getElementById('previous-list');

  const currentSection = document.getElementById('current-section');
  const upcomingSection = document.getElementById('upcoming-section');
  const previousSection = document.getElementById('previous-section');
  const noCourses = document.getElementById('no-courses');

  const parseDate = (value) => {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const metaText = (semester, role, style = 'paren') => {
    if (!semester && !role) return '';
    if (style === 'dot') return `${semester || ''}${role ? ', ' + role : ''}`;
    return `(${semester || ''}${role ? ', ' + role : ''})`;
  };

  const formatDate = (date) =>
    date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const makeCurrentCard = (course, start, end) => {
    const li = document.createElement('li');
    li.className = 'rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-2';

    li.innerHTML = `
      <a href="${course.url}" class="flex flex-wrap items-baseline gap-3 text-indigo-700 hover:underline">
        <span class="text-xl font-semibold">${course.title}</span>
        ${course.semester ? `<span class="text-sm">${metaText(course.semester, course.role)}</span>` : ''}
      </a>
      <p class="mt-1 text-sm text-gray-600">
        ${formatDate(start)} – ${formatDate(end)}
      </p>
    `;

    return li;
  };

  const makeUpcomingCard = (course, start, end) => {
    const li = document.createElement('li');
    li.className =
      'relative overflow-hidden rounded-2xl border border-indigo-200 bg-white/80 px-4 py-2 shadow-sm';

    li.innerHTML = `
      <div class="absolute left-0 top-0 h-full w-1.5 bg-indigo-500"></div>

      <a href="${course.url}" class="group block pl-2 text-indigo-600 hover:underline">
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-xl font-semibold text-indigo-600 group-hover:underline">
            ${course.title}
          </span>
        </div>

        ${
          course.semester
            ? `
          <p class="mt-1 text-sm text-gray-700">
            ${metaText(course.semester, course.role, 'dot')}
          </p>
        `
            : ''
        }
      </a>

      <p class="mt-2 pl-2 text-sm text-gray-600">
       ${formatDate(start)} – ${formatDate(end)}
      </p>
    `;

    return li;
  };

  const makePreviousItem = (course) => {
    const li = document.createElement('li');

    li.innerHTML = `
      <a href="${course.url}" class="text-indigo-600 hover:underline">
        ${course.title}
        ${course.semester ? metaText(course.semester, course.role) : ''}
      </a>
    `;

    return li;
  };

  document.querySelectorAll('#course-source .course-item').forEach((el) => {
    const course = {
      title: el.dataset.title,
      url: el.dataset.url,
      semester: el.dataset.semester,
      role: el.dataset.role,
    };

    const start = parseDate(el.dataset.start);
    const end = parseDate(el.dataset.end);

    if (start > today) {
      upcomingList.appendChild(makeUpcomingCard(course, start, end));
    } else if (start <= today && end >= today) {
      currentList.appendChild(makeCurrentCard(course, start, end));
    } else {
      previousList.appendChild(makePreviousItem(course));
    }
  });

  currentSection.classList.toggle('hidden', currentList.children.length === 0);
  upcomingSection.classList.toggle('hidden', upcomingList.children.length === 0);
  previousSection.classList.toggle('hidden', previousList.children.length === 0);

  noCourses.classList.toggle(
    'hidden',
    currentList.children.length + upcomingList.children.length + previousList.children.length > 0,
  );
});
