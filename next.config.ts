import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * standalone кладёт в .next/standalone сервер вместе с реально нужными
   * модулями — итоговый образ не тащит весь node_modules.
   */
  output: "standalone",
};

export default nextConfig;
