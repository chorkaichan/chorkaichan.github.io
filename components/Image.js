// Lazy by default: post images are large PNGs, and an eager <img> makes React add a
// high-priority <link rel="preload"> for each one, which delays the page's CSS and JS.
// Pass loading="eager" for images that are visible on first paint.
const Image = ({ loading = 'lazy', decoding = 'async', ...rest }) => (
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
  <img loading={loading} decoding={decoding} {...rest} />
)

export default Image
