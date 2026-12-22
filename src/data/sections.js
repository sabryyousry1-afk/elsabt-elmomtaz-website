// The page is a numbered journey. Order here = order on the page (and in the counter).
export const sections = [
  { id: 'top', ar: 'الأوضة', fr: 'El o2da' },
  { id: 'idea', ar: 'الفكرة', fr: 'El fekra' },
  { id: 'journey', ar: 'الرحلة', fr: 'El re7la' },
  { id: 'guests', ar: 'الضيوف', fr: 'El doyouf' },
  { id: 'behind', ar: 'الكواليس', fr: 'El kawalis' },
  { id: 'crew', ar: 'الشركاء', fr: 'El shoraka' },
  { id: 'host', ar: 'إياد', fr: 'Eyad' },
  { id: 'credits', ar: 'الكريدتس', fr: 'El credits' },
]

// links shown in the nav (subset of the sections)
export const navLinks = ['journey', 'guests', 'crew', 'host'].map((id) => sections.find((s) => s.id === id))
