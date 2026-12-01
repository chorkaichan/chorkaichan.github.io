const siteMetadata = {
  title: 'musicolare tech blog',
  author: 'Kaito Kikuchi',
  headerTitle: 'musicolare tech blog',
  description: '制作チームmusicolareの開発担当（@chorkaichan）による技術ブログです。',
  language: 'ja-jp',
  siteUrl: 'https://chorkaichan.github.io',
  siteRepo: 'https://github.com/chorkaichan/chorkaichan.github.io',
  siteLogo: '/static/images/logo.png',
  image: '/static/images/avatar.png',
  socialBanner: '/static/images/twitter-card.png',
  email: 'info@musicolare.com',
  github: 'https://github.com/chorkaichan',
  twitter: 'https://twitter.com/chorkaichan',
  // facebook: 'https://facebook.com',
  // youtube: 'https://youtube.com',
  // linkedin: 'https://www.linkedin.com',
  locale: 'ja-JP',
  analytics: {
    // supports plausible, simpleAnalytics or googleAnalytics
    plausibleDataDomain: 'chorkaichan.github.io', // e.g. tailwind-nextjs-starter-blog.vercel.app
    simpleAnalytics: false, // true or false
    googleAnalyticsId: 'G-41YTSW8FGL', // a GA4 measurement ID (Universal Analytics IDs no longer collect data)
  },
  comment: {
    // Comments use Disqus only (src/components/Comments.astro).
    disqusConfig: {
      // https://help.disqus.com/en/articles/1717111-what-s-a-shortname
      shortname: 'chorkaichan',
    },
  },
}

module.exports = siteMetadata
