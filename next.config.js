/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ktynjgnxxkvgwxiucbwa.supabase.co",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/signin",
        destination: "/login/helper",
        permanent: true,
      },
      {
        source: "/login",
        destination: "/login/helper",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
