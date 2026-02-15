/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: [
    'https://6000-firebase-studio-1769784762225.cluster-xpmcxs2fjnhg6xvn446ubtgpio.cloudworkstations.dev',
    'https://9000-firebase-studio-1769784762225.cluster-xpmcxs2fjnhg6xvn446ubtgpio.cloudworkstations.dev'
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

module.exports = nextConfig;
