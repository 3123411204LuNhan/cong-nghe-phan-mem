const products = require.context("../../../public/products", false, /^(?!\.\/bundaumamtom\.jpg$).*\.(?:webp|jpe?g|png)$/i);
const blogs = require.context("../../../public/blogs", false, /\.(?:webp|jpe?g|png)$/i);
const productFiles = new Set(products.keys());
const blogFiles = new Set(blogs.keys());

export const localPhoto = (path: string): number | undefined => {
  const [, directory, filename, extra] = path.split("/");
  if (!filename || extra) return undefined;
  if (directory === "products") {
    // Android uses the basename for its resource ID, so both URLs use the WebP asset.
    const key = filename === "bundaumamtom.jpg" ? "./bundaumamtom.webp" : `./${filename}`;
    return productFiles.has(key) ? products<number>(key) : undefined;
  }
  const key = `./${filename}`;
  return directory === "blogs" && blogFiles.has(key) ? blogs<number>(key) : undefined;
};
