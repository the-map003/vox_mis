export const suggestCopy = {
  title: {
    en: 'Share your ideas',
    rw: 'Sangiza Chorale Igitekerezo Cyawe',
  },
  subtitle: {
    en: 'Propose suggestions or rules that could benefit the entire choir. All submissions are anonymous — your identity is never recorded.',
  },
  backToLogin: {
    en: 'Back to sign in',
    rw: 'Subira ku kwinjira',
  },
  whatToSubmit: {
    en: 'What would you like to submit?',
    rw: 'Ushaka gutanga iki?',
  },
  seeOthers: {
    en: 'See other submissions!',
    rw: 'Reba abandi ibitekerezo batanze',
  },
  filter: {
    all: { en: 'All', rw: 'Byose' },
    suggestions: { en: 'Suggestions', rw: 'Inama' },
    rules: { en: 'Rules', rw: 'Amategeko' },
  },
  suggestion: {
    label: { en: 'Suggestion', rw: 'Inama Wagira Chorale' },
    description: {
      en: 'An idea to improve how the choir works or grows',
      // rw: 'Igitekerezo cyo kunoza imikorere cyangwa iterambere ry\'umuryango w\'abakristu',
    },
  },
  rule: {
    label: { en: 'Proposed rule', rw: 'Itegeko wumva rikenewe' },
    description: {
      en: 'A guideline you think the whole choir should follow',
      // rw: 'Itegeko wibwira ko umuryango wose w\'abakristu ugomba gukurikiza',
    },
  },
  yourSuggestion: {
    en: 'Your suggestion',
    rw: 'Igitekerezo cyawe',
  },
  yourRule: {
    en: 'Your proposed rule',
    rw: 'Itegeko ryawe',
  },
  placeholderSuggestion: {
    en: 'Describe your idea for improving the choir…',
    rw: 'Tanga igitekerezo cyawe cyo kunoza chorale',
  },
  placeholderRule: {
    en: 'Describe the rule you believe would help the choir…',
    rw: 'Tanga itegeko wumva ryagirira chorale akamaro',
  },
  submit: {
    en: 'Submit anonymously',
    rw: 'Ohereza utamenyesheje uwuriwe',
  },
  submitting: {
    en: 'Submitting…',
    rw: 'Birimo koherezwa…',
  },
  communitySubmissions: {
    en: 'Community submissions',
    rw: 'Ibyatanzwe n\'abandi',
  },
  table: {
    number: { en: '#', rw: 'N°' },
    type: { en: 'Type', rw: 'Ubwoko' },
    submission: { en: 'Submission', rw: 'Ibyatanzwe' },
    submitted: { en: 'Submitted', rw: 'Itariki' },
    rule: { en: 'Rule', rw: 'Itegeko' },
    suggestion: { en: 'Suggestion', rw: 'Inama' },
  },
  loading: {
    en: 'Loading submissions…',
    rw: 'Birimo gupakurura ibyatanzwe…',
  },
  empty: {
    en: 'No submissions yet. Be the first to share an idea.',
    rw: 'Nta cyatanzwe. Ba uwambere usangiza igitekerezo.',
  },
  emptyFilter: {
    en: 'No submissions match this filter.',
    rw: 'Nta cyatanzwe gihuye n\'uyu mugaragaro.',
  },
  toast: {
    success: {
      en: 'Your submission was received anonymously',
      rw: 'Icyatanzwe cyakiriwe utamenyesheje uwuriwe',
    },
    error: {
      en: 'Could not submit your suggestion',
      rw: 'Ntibyashobotse gutanga igitekerezo cyawe',
    },
    minLength: {
      en: 'Please write at least 10 characters.',
      rw: 'Andika byibuze inyuguti 10.',
    },
  },
} as const;
