const nextConfig = {
  output: "export",
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
