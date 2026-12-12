import type { Metadata } from "next";
import type { ReactNode } from "react";
import { projectName } from "../config/project";
import "./globals.css";

const revision = process.env.VERCEL_GIT_COMMIT_SHA?.trim();

export const metadata: Metadata = {
  title: { default: projectName, template: "%s | " + projectName },
  description: "Explora ciudades y municipios de Colombia con mapas y datos de ruido, seguridad, movilidad y condiciones de vida según la cobertura local.",
  other: revision && /^[a-f0-9]{40}$/i.test(revision) ? { "build-revision": revision.toLowerCase() } : undefined,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CO">
      <body className="bg-[#f9f6ee] text-stone-900 antialiased">
        <a
          href="#contenido-principal"
          className="sr-only fixed left-3 top-3 z-[1000] rounded-md bg-white px-3 py-2 text-sm font-semibold text-emerald-950 underline focus:not-sr-only"
        >
          Saltar al contenido principal
        </a>
        <div id="contenido-principal" tabIndex={-1}>{children}</div>
      </body>
    </html>
  );
}
