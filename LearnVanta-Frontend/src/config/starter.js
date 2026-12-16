// A read-only snapshot generated from seed_data on an empty development database.
// Only public catalog reads can use this fallback. No account data is cached.
import data from './starter.json';

export function starterData(endpoint) {
  const { pathname, searchParams } = new URL(endpoint, 'https://local.invalid');
  const [, , group, key, id] = pathname.split('/');
  const { classes, subjects, chapters, videos } = data;
  const findClass = key => classes.find(c => c.id === key);
  const subject = id => {
    const row = subjects.find(s => s.id === id);
    return row && {...row, class_ref: findClass(row.classId)};
  };
  const chapter = id => {
    const row = chapters.find(c => c.id === id);
    return row && {...row, subject: subject(row.subject)};
  };
  const subjectFilter = searchParams.get('subject');
  if (group === 'classes') return key ? findClass(key) : classes;
  if (group === 'subjects') {
    if (key === 'detail') return subject(id);
    if (!key) return subjects;
    if (key === 'search') return matching(subjects, searchParams.get('q'));
    return subjects.filter(s => s.classId === key);
  }
  if (group === 'chapters') {
    if (key === 'detail') return chapter(id);
    if (key === 'search') return matching(chapters, searchParams.get('q'));
    const filter = key || subjectFilter;
    return filter ? chapters.filter(c => c.subject === filter) : chapters;
  }
  if (group === 'videos') {
    if (key === 'chapter') return videos.filter(v => v.chapterId === id);
    if (key === 'trending') return videos.filter(v => v.isTrending);
    if (key) {
      const row = videos.find(v => v.id === key);
      return row && {...row, chapter: chapter(row.chapterId), subject: subject(row.subjectId), class_data: findClass(row.classId)};
    }
    const rows = matching(videos, searchParams.get('search'))
      .filter(v => !subjectFilter || v.subjectId === subjectFilter);
    return searchParams.get('ordering') === '-views' ? rows.sort((a,b) => b.views - a.views) : rows;
  }
}

function matching(rows, text) {
  return rows.filter(row => (row.title || row.name).toLowerCase().includes((text || '').toLowerCase()));
}
