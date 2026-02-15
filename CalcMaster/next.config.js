/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // বিল্ড করার সময় টাইপস্ক্রিপ্ট এরর থাকলেও সাইট লাইভ হবে
    ignoreBuildErrors: true,
  },
  eslint: {
    // বিল্ড করার সময় লিন্টিং এরর ইগনোর করবে
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
