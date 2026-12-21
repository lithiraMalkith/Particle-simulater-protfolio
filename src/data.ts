export type Project = {
  title: string;
  description: string;
  url: string;
  source?: string;
  image?: string;
};

export const names = ['Portrait', 'React', 'Tailwind CSS', 'Three.js', 'Selected work', 'AI lab', 'About'];
export const techSummaries = [
  'I build reusable components that keep forms, menus, and live data in sync.',
  'I design responsive layouts that adapt from phones to desktops.',
  'I bring 3D scenes to life with particles, camera movement, and touch controls.',
];
export const particleDemo = {
  title: 'Particle study',
  description: 'Compare a recorded animation with live WebGL particles. Scrub both versions together and change the particle density.',
  url: './particle-rendering-comparison.html',
};
export const macbook = {
  title: 'MacBook Pro',
  description: 'I used React Three Fiber and GSAP to rotate a 3D MacBook and reveal its features as you scroll.',
  url: 'https://apple-mac-book-clone.vercel.app/',
  source: 'https://github.com/lithiraMalkith/Apple-MacBook-Clone',
};
export const github = { title: 'All repositories', url: 'https://github.com/lithiraMalkith' };
// Project links, previews and assistant responses use the same catalog.
function hosted(title: string, repo: string, slug: string, description: string) {
  return {
    title, description, source: github.url + '/' + repo,
    url: 'https://' + slug + '.vercel.app/', image: './projects/' + slug + '.webp',
  };
}
export const projects: Project[] = [
  macbook,
  hosted('SignSpeak', 'Sign-Detector', 'sign-detector-tawny',
    'An audio-to-sign-language interface that pairs speech transcription with a 3D signing avatar.'),
  hosted('Ceylon Wall Decor', 'WallDecor', 'wall-decor-nu',
    'A storefront for hand-sculpted Sri Lankan wall art, with a draggable gallery and a custom design studio.'),
  hosted('PulseTix', 'PulseTix', 'pulse-tix',
    'An event discovery site for exploring concerts and festivals by artist, venue and date.'),
  hosted('Verdant Estates', 'Verdant', 'verdant-beryl',
    'A real estate site where visitors can explore homes, browse property listings and reach an agent.'),
  hosted('Creamy Heaven', 'Creamy-Heaven', 'creamy-heaven',
    'A bakery storefront for exploring handmade cakes, browsing desserts and requesting custom orders.'),
  hosted('Venue Reserve', 'VenueReserve', 'venue-reserve',
    'A venue finder that puts location, guest capacity and daily rates together for event planners.'),
  hosted('Lola Studio', 'LolaStudio', 'lola-studio',
    'A collection of handcrafted home décor from Negombo, with a shop and stories about the artisans.'),
  hosted('SSL Sign Renderer', 'SSL-Transformer', 'ssl-transformer',
    'A prototype for visualizing Sinhala speech as Sri Lankan Sign Language. Translation requires a connected backend.'),
  particleDemo,
];
