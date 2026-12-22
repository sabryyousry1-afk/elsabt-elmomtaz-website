// One place for every outbound link. Empty strings are hidden automatically.
// TODO (Sabry): replace the two direct links with the real video URLs.
export const links = {
  youtube: 'https://www.youtube.com/@mogzz',
  firstEpisode: '', //  → direct URL of the first video; falls back to the channel
  documentary: '', //   → direct URL of «السبت سبعة إلا»; falls back to the channel
  instagram: '',
  tiktok: '',
  facebook: '',
}

export const href = (key) => links[key] || links.youtube
