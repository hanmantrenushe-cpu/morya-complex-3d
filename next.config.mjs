/** @type {import('next').NextConfig} */
const nextConfig = {
  // drei <Html> labels double-mount noisily under StrictMode in dev
  reactStrictMode: false,
  transpilePackages: ['three'],
};

export default nextConfig;
