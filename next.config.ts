import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les guides livrés avec le projet doivent être inclus dans la fonction
  // de téléchargement sur Vercel (sinon le dossier private/pdfs n'est pas embarqué).
  outputFileTracingIncludes: {
    "/api/download/[token]": ["./private/pdfs/**"],
    "/api/admin/products/[id]/pdf": ["./private/pdfs/**"],
  },
  // PDF et images : pas de compression ni de limite de corps inutile.
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;
